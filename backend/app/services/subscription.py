import uuid

from app.config import Settings
from app.models.schemas import (
    CheckoutRequest,
    CheckoutResponse,
    EventsResponse,
    MockPaymentCompleteResponse,
    StripeWebhookResponse,
    SubscriptionEvent,
    SubscriptionRecord,
    SubscriptionState,
)
from app.providers.base import PaymentProvider, ProviderWebhookEvent
from app.services.store import ProcessedEventStore, SubscriptionStore, processed_event_store, subscription_store
from app.validation.rules import validate_email, validate_plan_id


class ServiceError(Exception):
    def __init__(
        self,
        message: str,
        *,
        status_code: int = 400,
        execution_id: str | None = None,
        correlation_id: str | None = None,
        internal_detail: str | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.execution_id = execution_id
        self.correlation_id = correlation_id
        self.internal_detail = internal_detail


class SubscriptionService:
    def __init__(
        self,
        *,
        provider: PaymentProvider,
        settings: Settings,
        subscriptions: SubscriptionStore | None = None,
        processed_events: ProcessedEventStore | None = None,
    ) -> None:
        self._provider = provider
        self._settings = settings
        self._subscriptions = subscriptions or subscription_store
        self._processed_events = processed_events or processed_event_store

    async def create_checkout(self, request: CheckoutRequest) -> CheckoutResponse:
        execution_id = str(uuid.uuid4())
        correlation_id = str(uuid.uuid4())

        email_issue = validate_email(request.email, request.locale)
        if email_issue:
            raise ServiceError(
                email_issue,
                status_code=400,
                execution_id=execution_id,
                correlation_id=correlation_id,
            )

        plan_issue = validate_plan_id(request.plan_id, request.locale)
        if plan_issue:
            raise ServiceError(
                plan_issue,
                status_code=400,
                execution_id=execution_id,
                correlation_id=correlation_id,
            )

        customer_id = f"cust_{uuid.uuid4().hex[:20]}"
        try:
            session = await self._provider.create_checkout_session(
                email=request.email,
                plan_id=request.plan_id,
                locale=request.locale,
                customer_id=customer_id,
                correlation_id=correlation_id,
                app_base_url=self._settings.app_base_url,
            )
        except Exception as exc:
            raise ServiceError(
                "Unable to create checkout session at this time.",
                status_code=502,
                execution_id=execution_id,
                correlation_id=correlation_id,
                internal_detail=str(exc),
            ) from exc

        self._subscriptions.upsert_checkout(
            customer_id=customer_id,
            email=request.email.strip(),
            plan_id=request.plan_id,
            state=SubscriptionState.CHECKOUT_CREATED,
            session_id=session.session_id,
            provider=self._provider.name,
            correlation_id=correlation_id,
        )
        return CheckoutResponse(
            executionId=execution_id,
            correlationId=correlation_id,
            customerId=customer_id,
            planId=request.plan_id,
            state=SubscriptionState.CHECKOUT_CREATED,
            sessionId=session.session_id,
            checkoutUrl=session.checkout_url,
        )

    def handle_webhook(self, payload: bytes, signature: str | None) -> StripeWebhookResponse:
        execution_id = str(uuid.uuid4())
        correlation_id = str(uuid.uuid4())
        try:
            event = self._provider.parse_webhook_event(payload, signature)
        except ValueError as exc:
            raise ServiceError(
                "Webhook signature verification failed.",
                status_code=400,
                execution_id=execution_id,
                correlation_id=correlation_id,
                internal_detail=str(exc),
            ) from exc
        except Exception as exc:
            raise ServiceError(
                "Webhook payload could not be processed.",
                status_code=400,
                execution_id=execution_id,
                correlation_id=correlation_id,
                internal_detail=str(exc),
            ) from exc
        return self._apply_event(event, execution_id=execution_id, correlation_id=correlation_id)

    def complete_mock_payment(self, session_id: str) -> MockPaymentCompleteResponse:
        execution_id = str(uuid.uuid4())
        customer_id = self._subscriptions.get_customer_id_by_session(session_id)
        if customer_id is None:
            raise ServiceError(
                "Unknown sessionId.",
                status_code=404,
                execution_id=execution_id,
            )
        record = self._subscriptions.get(customer_id)
        assert record is not None

        if self._provider.name != "mock":
            raise ServiceError(
                "Mock payment completion is available only when payment_provider=mock.",
                status_code=400,
                execution_id=execution_id,
                correlation_id=record.correlation_id,
            )

        event_ids: list[str] = []
        failed = record.email.strip().lower() == "fail@demo.invalid"
        for event in self._provider.build_mock_events(session_id, failed=failed):
            result = self._apply_event(
                event,
                execution_id=execution_id,
                correlation_id=record.correlation_id,
            )
            if not result.duplicate:
                event_ids.append(event.event_id)

        refreshed = self._subscriptions.get(customer_id)
        assert refreshed is not None
        return MockPaymentCompleteResponse(
            executionId=execution_id,
            correlationId=refreshed.correlation_id,
            customerId=customer_id,
            state=refreshed.state,
            appliedEventIds=event_ids,
        )

    def get_subscription(self, customer_id: str) -> SubscriptionRecord:
        record = self._subscriptions.get(customer_id)
        if record is None:
            raise ServiceError("Subscription not found.", status_code=404)
        return record

    def get_events(self, customer_id: str) -> EventsResponse:
        record = self.get_subscription(customer_id)
        return EventsResponse(customerId=customer_id, events=record.events)

    def _apply_event(
        self,
        event: ProviderWebhookEvent,
        *,
        execution_id: str,
        correlation_id: str,
    ) -> StripeWebhookResponse:
        if self._processed_events.contains(event.event_id):
            return StripeWebhookResponse(
                executionId=execution_id,
                correlationId=correlation_id,
                accepted=True,
                duplicate=True,
            )

        customer_id = event.customer_id
        if not customer_id and event.session_id:
            customer_id = self._subscriptions.get_customer_id_by_session(event.session_id)
        if not customer_id:
            raise ServiceError(
                "Webhook event is missing customer reference.",
                status_code=400,
                execution_id=execution_id,
                correlation_id=correlation_id,
            )

        existing = self._subscriptions.get(customer_id)
        if existing is None:
            raise ServiceError(
                "Subscription not found for webhook event.",
                status_code=404,
                execution_id=execution_id,
                correlation_id=correlation_id,
            )

        new_state = _state_for_event(event.event_type, existing.state)
        event_model = SubscriptionEvent(id=event.event_id, type=event.event_type, state=new_state)
        if new_state == existing.state:
            self._subscriptions.add_event_only(customer_id, event_model)
        else:
            self._subscriptions.update_state(customer_id=customer_id, new_state=new_state, event=event_model)

        self._processed_events.add(event.event_id)
        return StripeWebhookResponse(
            executionId=execution_id,
            correlationId=existing.correlation_id,
            accepted=True,
            duplicate=False,
            state=new_state,
        )


def _state_for_event(event_type: str, current_state: SubscriptionState) -> SubscriptionState:
    transitions = {
        "checkout.session.completed": SubscriptionState.PENDING,
        "invoice.paid": SubscriptionState.ACTIVE,
        "invoice.payment_failed": SubscriptionState.PAYMENT_FAILED,
        "customer.subscription.deleted": SubscriptionState.CANCELED,
    }
    return transitions.get(event_type, current_state)
