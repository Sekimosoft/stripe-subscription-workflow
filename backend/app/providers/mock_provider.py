import json
import uuid

from app.models.schemas import Locale
from app.providers.base import PaymentProvider, ProviderCheckoutSession, ProviderWebhookEvent


class MockPaymentProvider(PaymentProvider):
    name = "mock"

    async def create_checkout_session(
        self,
        *,
        email: str,
        plan_id: str,
        locale: Locale,
        customer_id: str,
        correlation_id: str,
        app_base_url: str,
    ) -> ProviderCheckoutSession:
        _ = (plan_id, locale, customer_id, correlation_id)
        if email.strip().lower() == "fail@demo.invalid":
            raise RuntimeError("Mock provider forced failure for testing.")
        session_id = f"mock_cs_{uuid.uuid4().hex[:20]}"
        checkout_url = f"{app_base_url.rstrip('/')}/mock/checkout/{session_id}"
        return ProviderCheckoutSession(session_id=session_id, checkout_url=checkout_url)

    def parse_webhook_event(self, payload: bytes, signature: str | None) -> ProviderWebhookEvent:
        _ = signature
        raw = json.loads(payload.decode("utf-8"))
        event_id = str(raw["id"])
        event_type = str(raw["type"])
        data_object = raw.get("data", {}).get("object", {})
        metadata = data_object.get("metadata") or {}
        return ProviderWebhookEvent(
            event_id=event_id,
            event_type=event_type,
            customer_id=data_object.get("client_reference_id") or metadata.get("customer_id"),
            session_id=data_object.get("id"),
            metadata=metadata,
        )

    def build_mock_success_events(self, session_id: str) -> list[ProviderWebhookEvent]:
        return [
            ProviderWebhookEvent(
                event_id=f"evt_mock_checkout_{uuid.uuid4().hex[:12]}",
                event_type="checkout.session.completed",
                customer_id=None,
                session_id=session_id,
                metadata={},
            ),
            ProviderWebhookEvent(
                event_id=f"evt_mock_invoice_paid_{uuid.uuid4().hex[:12]}",
                event_type="invoice.paid",
                customer_id=None,
                session_id=session_id,
                metadata={},
            ),
        ]
