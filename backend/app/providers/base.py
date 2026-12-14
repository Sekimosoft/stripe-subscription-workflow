from abc import ABC, abstractmethod
from dataclasses import dataclass

from app.models.schemas import Locale


@dataclass
class ProviderCheckoutSession:
    session_id: str
    checkout_url: str


@dataclass
class ProviderWebhookEvent:
    event_id: str
    event_type: str
    customer_id: str | None = None
    session_id: str | None = None
    metadata: dict | None = None


class PaymentProvider(ABC):
    name: str

    @abstractmethod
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
        raise NotImplementedError

    @abstractmethod
    def parse_webhook_event(self, payload: bytes, signature: str | None) -> ProviderWebhookEvent:
        raise NotImplementedError

    def build_mock_events(self, session_id: str, *, failed: bool) -> list[ProviderWebhookEvent]:
        raise NotImplementedError("Mock payment simulation is only available for mock provider.")
