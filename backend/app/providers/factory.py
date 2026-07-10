from app.config import Settings
from app.providers.base import PaymentProvider
from app.providers.mock_provider import MockPaymentProvider
from app.providers.stripe_provider import StripePaymentProvider


def get_payment_provider(settings: Settings) -> PaymentProvider:
    provider = settings.payment_provider.lower().strip()
    if provider == "mock":
        return MockPaymentProvider()
    if provider == "stripe":
        if not settings.stripe_secret_key or not settings.stripe_webhook_secret:
            raise ValueError(
                "Stripe provider requires STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET."
            )
        return StripePaymentProvider(
            secret_key=settings.stripe_secret_key,
            webhook_secret=settings.stripe_webhook_secret,
        )
    raise ValueError(f"Unsupported payment provider: {settings.payment_provider}")
