import json
import time

import pytest
import stripe
from httpx import ASGITransport, AsyncClient

from app.config import get_settings
from app.main import app
from app.models.schemas import SubscriptionState
from app.services.store import processed_event_store, subscription_store


@pytest.fixture(autouse=True)
def reset_state():
    subscription_store.clear()
    processed_event_store.clear()
    get_settings.cache_clear()
    app.dependency_overrides.clear()
    yield
    subscription_store.clear()
    processed_event_store.clear()
    get_settings.cache_clear()
    app.dependency_overrides.clear()


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.mark.asyncio
async def test_mock_checkout_success(client, monkeypatch):
    monkeypatch.setenv("PAYMENT_PROVIDER", "mock")

    response = await client.post(
        "/api/v1/checkout",
        json={"email": "alice@demo.local", "planId": "pro_monthly", "locale": "en"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["state"] == "checkout_created"
    assert data["customerId"].startswith("cust_")
    assert data["sessionId"].startswith("mock_cs_")
    assert data["executionId"]
    assert data["correlationId"]


@pytest.mark.asyncio
async def test_mock_checkout_failure_email(client, monkeypatch):
    monkeypatch.setenv("PAYMENT_PROVIDER", "mock")

    response = await client.post(
        "/api/v1/checkout",
        json={"email": "fail@demo.invalid", "planId": "pro_monthly", "locale": "en"},
    )
    assert response.status_code == 200
    checkout = response.json()
    payload = {"sessionId": checkout["sessionId"]}
    result = await client.post("/api/v1/mock/complete-payment", json=payload)
    assert result.status_code == 200
    assert result.json()["state"] == "payment_failed"
    repeated = await client.post("/api/v1/mock/complete-payment", json=payload)
    assert repeated.json()["appliedEventIds"] == []
    events = await client.get(f"/api/v1/events/{checkout['customerId']}")
    assert [e["type"] for e in events.json()["events"]] == [
        "checkout.session.completed", "invoice.payment_failed"
    ]


def _stripe_signature_header(payload: str, secret: str) -> str:
    timestamp = int(time.time())
    signed_payload = f"{timestamp}.{payload}"
    signature = stripe.WebhookSignature._compute_signature(signed_payload, secret)
    return f"t={timestamp},v1={signature}"


@pytest.mark.asyncio
async def test_webhook_signature_valid_invalid(client, monkeypatch):
    monkeypatch.setenv("PAYMENT_PROVIDER", "stripe")
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_demo")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", "whsec_test")

    subscription_store.upsert_checkout(
        customer_id="cust_test_01",
        email="demo@local.test",
        plan_id="pro_monthly",
        state=SubscriptionState.CHECKOUT_CREATED,
        session_id="cs_test_01",
        provider="stripe",
        correlation_id="corr_test_01",
    )

    event = {
        "id": "evt_test_01",
        "object": "event",
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": "cs_test_01",
                "object": "checkout.session",
                "client_reference_id": "cust_test_01",
                "metadata": {"customer_id": "cust_test_01"},
            }
        },
    }
    payload = json.dumps(event, separators=(",", ":"))
    valid_header = _stripe_signature_header(payload, "whsec_test")

    valid = await client.post(
        "/api/v1/webhook/stripe",
        headers={"Stripe-Signature": valid_header, "Content-Type": "application/json"},
        content=payload.encode("utf-8"),
    )
    assert valid.status_code == 200
    assert valid.json()["accepted"] is True
    assert valid.json()["state"] == "pending"

    invalid = await client.post(
        "/api/v1/webhook/stripe",
        headers={"Stripe-Signature": "t=123,v1=deadbeef", "Content-Type": "application/json"},
        content=payload.encode("utf-8"),
    )
    assert invalid.status_code == 400
    assert invalid.json()["detail"]["error"] == "Webhook signature verification failed."


@pytest.mark.asyncio
async def test_duplicate_event_idempotency(client, monkeypatch):
    monkeypatch.setenv("PAYMENT_PROVIDER", "stripe")
    monkeypatch.setenv("STRIPE_SECRET_KEY", "sk_test_demo")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", "whsec_test")

    subscription_store.upsert_checkout(
        customer_id="cust_test_02",
        email="demo2@local.test",
        plan_id="pro_monthly",
        state=SubscriptionState.CHECKOUT_CREATED,
        session_id="cs_test_02",
        provider="stripe",
        correlation_id="corr_test_02",
    )

    event = {
        "id": "evt_test_dup_01",
        "object": "event",
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": "cs_test_02",
                "object": "checkout.session",
                "client_reference_id": "cust_test_02",
                "metadata": {"customer_id": "cust_test_02"},
            }
        },
    }
    payload = json.dumps(event, separators=(",", ":"))
    header = _stripe_signature_header(payload, "whsec_test")

    first = await client.post(
        "/api/v1/webhook/stripe",
        headers={"Stripe-Signature": header, "Content-Type": "application/json"},
        content=payload.encode("utf-8"),
    )
    second = await client.post(
        "/api/v1/webhook/stripe",
        headers={"Stripe-Signature": header, "Content-Type": "application/json"},
        content=payload.encode("utf-8"),
    )
    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["duplicate"] is True


@pytest.mark.asyncio
async def test_subscription_state_transition(client, monkeypatch):
    monkeypatch.setenv("PAYMENT_PROVIDER", "mock")

    checkout = await client.post(
        "/api/v1/checkout",
        json={"email": "state@demo.local", "planId": "pro_monthly", "locale": "ja"},
    )
    assert checkout.status_code == 200
    checkout_data = checkout.json()
    customer_id = checkout_data["customerId"]
    session_id = checkout_data["sessionId"]

    before = await client.get(f"/api/v1/subscription/{customer_id}")
    assert before.status_code == 200
    assert before.json()["state"] == "checkout_created"

    complete = await client.post(
        "/api/v1/mock/complete-payment",
        json={"sessionId": session_id},
    )
    assert complete.status_code == 200
    assert complete.json()["state"] == "active"
    assert len(complete.json()["appliedEventIds"]) == 2

    after = await client.get(f"/api/v1/subscription/{customer_id}")
    assert after.status_code == 200
    assert after.json()["state"] == "active"

    events = await client.get(f"/api/v1/events/{customer_id}")
    assert events.status_code == 200
    event_states = [e["state"] for e in events.json()["events"]]
    assert event_states == ["pending", "active"]


@pytest.mark.asyncio
async def test_sanitized_error_for_provider_misconfiguration(client, monkeypatch):
    monkeypatch.setenv("PAYMENT_PROVIDER", "stripe")
    monkeypatch.delenv("STRIPE_SECRET_KEY", raising=False)
    monkeypatch.delenv("STRIPE_WEBHOOK_SECRET", raising=False)

    response = await client.post(
        "/api/v1/checkout",
        json={"email": "safe@demo.local", "planId": "pro_monthly", "locale": "en"},
    )
    assert response.status_code == 500
    detail = response.json()["detail"]
    assert detail["error"] == "Payment provider configuration is invalid."
    assert "STRIPE_SECRET_KEY" not in detail["error"]
