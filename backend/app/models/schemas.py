from datetime import datetime, timezone
from enum import Enum

from pydantic import BaseModel, Field


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class Locale(str, Enum):
    EN = "en"
    JA = "ja"


class SubscriptionState(str, Enum):
    INITIAL = "initial"
    CHECKOUT_CREATED = "checkout_created"
    PENDING = "pending"
    ACTIVE = "active"
    PAYMENT_FAILED = "payment_failed"
    CANCELED = "canceled"


class Plan(BaseModel):
    id: str
    name: str
    description: str
    currency: str
    amount: int
    interval: str


class CheckoutRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    plan_id: str = Field(..., alias="planId", min_length=1, max_length=64)
    locale: Locale = Locale.EN

    model_config = {"populate_by_name": True}


class CheckoutResponse(BaseModel):
    execution_id: str = Field(..., alias="executionId")
    correlation_id: str = Field(..., alias="correlationId")
    customer_id: str = Field(..., alias="customerId")
    plan_id: str = Field(..., alias="planId")
    state: SubscriptionState
    session_id: str = Field(..., alias="sessionId")
    checkout_url: str = Field(..., alias="checkoutUrl")

    model_config = {"populate_by_name": True}


class StripeWebhookResponse(BaseModel):
    execution_id: str = Field(..., alias="executionId")
    correlation_id: str = Field(..., alias="correlationId")
    accepted: bool
    duplicate: bool = False
    state: SubscriptionState | None = None

    model_config = {"populate_by_name": True}


class MockPaymentCompleteRequest(BaseModel):
    session_id: str = Field(..., alias="sessionId", min_length=1, max_length=255)

    model_config = {"populate_by_name": True}


class MockPaymentCompleteResponse(BaseModel):
    execution_id: str = Field(..., alias="executionId")
    correlation_id: str = Field(..., alias="correlationId")
    customer_id: str = Field(..., alias="customerId")
    state: SubscriptionState
    applied_event_ids: list[str] = Field(..., alias="appliedEventIds")

    model_config = {"populate_by_name": True}


class SubscriptionEvent(BaseModel):
    id: str
    type: str
    state: SubscriptionState
    created_at: str = Field(default_factory=utc_now_iso, alias="createdAt")

    model_config = {"populate_by_name": True}


class SubscriptionRecord(BaseModel):
    customer_id: str = Field(..., alias="customerId")
    email: str
    plan_id: str = Field(..., alias="planId")
    state: SubscriptionState
    session_id: str = Field(..., alias="sessionId")
    provider: str
    correlation_id: str = Field(..., alias="correlationId")
    events: list[SubscriptionEvent] = Field(default_factory=list)

    model_config = {"populate_by_name": True}


class EventsResponse(BaseModel):
    customer_id: str = Field(..., alias="customerId")
    events: list[SubscriptionEvent]

    model_config = {"populate_by_name": True}


class ErrorResponse(BaseModel):
    error: str
    execution_id: str | None = Field(default=None, alias="executionId")
    correlation_id: str | None = Field(default=None, alias="correlationId")

    model_config = {"populate_by_name": True}
