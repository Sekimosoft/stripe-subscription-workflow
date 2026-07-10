import stripe

from app.models.schemas import Locale
from app.providers.base import PaymentProvider, ProviderCheckoutSession, ProviderWebhookEvent


class StripePaymentProvider(PaymentProvider):
    name = "stripe"

    def __init__(self, secret_key: str, webhook_secret: str):
        self._secret_key = secret_key
        self._webhook_secret = webhook_secret
        stripe.api_key = secret_key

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
        session = stripe.checkout.Session.create(
            mode="subscription",
            customer_email=email,
            locale=locale.value,
            success_url=f"{app_base_url.rstrip('/')}/checkout/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{app_base_url.rstrip('/')}/checkout/cancel",
            line_items=[
                {
                    "price_data": {
                        "currency": "usd",
                        "product_data": {"name": "Pro Monthly", "description": "Fictional demo subscription"},
                        "unit_amount": 2900,
                        "recurring": {"interval": "month"},
                    },
                    "quantity": 1,
                }
            ],
            client_reference_id=customer_id,
            metadata={
                "plan_id": plan_id,
                "customer_id": customer_id,
                "correlation_id": correlation_id,
            },
        )
        return ProviderCheckoutSession(session_id=str(session.id), checkout_url=str(session.url))

    def parse_webhook_event(self, payload: bytes, signature: str | None) -> ProviderWebhookEvent:
        if not signature:
            raise ValueError("Missing Stripe signature.")
        try:
            event = stripe.Webhook.construct_event(
                payload=payload,
                sig_header=signature,
                secret=self._webhook_secret,
            )
        except stripe.error.SignatureVerificationError as exc:
            raise ValueError("Invalid Stripe signature.") from exc
        payload_object = event.data.object
        metadata = _get_obj_value(payload_object, "metadata") or {}
        if not isinstance(metadata, dict):
            if hasattr(metadata, "to_dict_recursive"):
                metadata = metadata.to_dict_recursive()
            elif hasattr(metadata, "to_dict"):
                metadata = metadata.to_dict()
            else:
                metadata = {}
        customer_id = _get_obj_value(payload_object, "client_reference_id") or metadata.get("customer_id")
        return ProviderWebhookEvent(
            event_id=str(event.id),
            event_type=str(event.type),
            customer_id=customer_id,
            session_id=_get_obj_value(payload_object, "id"),
            metadata=metadata,
        )


def _get_obj_value(value, key: str):
    if isinstance(value, dict):
        return value.get(key)
    return getattr(value, key, None)
