import uuid

from fastapi import APIRouter, Depends, Header, HTTPException, Request

from app.config import Settings, get_settings
from app.models.schemas import (
    CheckoutRequest,
    CheckoutResponse,
    ErrorResponse,
    EventsResponse,
    MockPaymentCompleteRequest,
    MockPaymentCompleteResponse,
    Plan,
    StripeWebhookResponse,
    SubscriptionRecord,
)
from app.providers.factory import get_payment_provider
from app.services.subscription import ServiceError, SubscriptionService

router = APIRouter(prefix="/api/v1")

PLANS = [
    Plan(
        id="pro_monthly",
        name="Pro Monthly",
        description="Fictional recurring plan for portfolio demo.",
        currency="usd",
        amount=2900,
        interval="month",
    )
]


def get_subscription_service(settings: Settings = Depends(get_settings)) -> SubscriptionService:
    try:
        provider = get_payment_provider(settings)
        return SubscriptionService(provider=provider, settings=settings)
    except ValueError:
        execution_id = str(uuid.uuid4())
        correlation_id = str(uuid.uuid4())
        raise HTTPException(
            status_code=500,
            detail=ErrorResponse(
                error="Payment provider configuration is invalid.",
                executionId=execution_id,
                correlationId=correlation_id,
            ).model_dump(by_alias=True),
        ) from None


@router.get("/health")
async def health(settings: Settings = Depends(get_settings)) -> dict[str, str]:
    return {"status": "ok", "provider": settings.payment_provider}


@router.get("/plans", response_model=list[Plan])
async def plans() -> list[Plan]:
    return PLANS


@router.post(
    "/checkout",
    response_model=CheckoutResponse,
    responses={400: {"model": ErrorResponse}, 502: {"model": ErrorResponse}},
)
async def checkout(
    request: CheckoutRequest,
    service: SubscriptionService = Depends(get_subscription_service),
) -> CheckoutResponse:
    try:
        return await service.create_checkout(request)
    except ServiceError as exc:
        return _error_to_response(exc)


@router.post(
    "/webhook/stripe",
    response_model=StripeWebhookResponse,
    responses={400: {"model": ErrorResponse}, 404: {"model": ErrorResponse}},
)
async def stripe_webhook(
    request: Request,
    stripe_signature: str | None = Header(default=None, alias="Stripe-Signature"),
    service: SubscriptionService = Depends(get_subscription_service),
) -> StripeWebhookResponse:
    payload = await request.body()
    try:
        return service.handle_webhook(payload, stripe_signature)
    except ServiceError as exc:
        return _error_to_response(exc)


@router.post(
    "/mock/complete-payment",
    response_model=MockPaymentCompleteResponse,
    responses={400: {"model": ErrorResponse}, 404: {"model": ErrorResponse}},
)
async def mock_complete_payment(
    request: MockPaymentCompleteRequest,
    service: SubscriptionService = Depends(get_subscription_service),
) -> MockPaymentCompleteResponse:
    try:
        return service.complete_mock_payment(request.session_id)
    except ServiceError as exc:
        return _error_to_response(exc)


@router.get(
    "/subscription/{customer_id}",
    response_model=SubscriptionRecord,
    responses={404: {"model": ErrorResponse}},
)
async def subscription(
    customer_id: str,
    service: SubscriptionService = Depends(get_subscription_service),
) -> SubscriptionRecord:
    try:
        return service.get_subscription(customer_id)
    except ServiceError as exc:
        return _error_to_response(exc)


@router.get("/events/{customer_id}", response_model=EventsResponse, responses={404: {"model": ErrorResponse}})
async def events(
    customer_id: str,
    service: SubscriptionService = Depends(get_subscription_service),
) -> EventsResponse:
    try:
        return service.get_events(customer_id)
    except ServiceError as exc:
        return _error_to_response(exc)


def _error_to_response(exc: ServiceError):
    raise HTTPException(
        status_code=exc.status_code,
        detail=ErrorResponse(
            error=exc.message,
            executionId=exc.execution_id,
            correlationId=exc.correlation_id,
        ).model_dump(by_alias=True),
    )
