# Stripe Subscription Workflow

**From plan selection to signed webhook — subscription state you can audit.**

A portfolio demo by [Sekimosoft](https://sekimosoft.com) from the BizDXAI platform.

**Status:** v1.0.0 — Public demo uses Mock provider (no API keys)  
**Repository:** https://github.com/Sekimosoft/stripe-subscription-workflow  
**Languages:** EN / JP toggle (default EN)

Copyright © Sekimosoft. No license is granted for reuse.

---

## 1. What it does

Demonstrates a subscription checkout and webhook lifecycle:

| Step | Action |
|---|---|
| **Plan selection** | Choose the fictional Pro Monthly plan |
| **Create checkout** | Create a checkout session (Mock or Stripe) |
| **Payment** | Mock: complete in UI; Stripe: hosted checkout in test mode |
| **Webhook** | Verify signature, idempotent event handling |
| **Status** | Subscription state + event audit log |

**Public demo default:** Mock provider — no Stripe keys required.

**Stripe mode:** Real adapter with test/sandbox credentials (server-side secrets only).

---

## 2. Business problem

SaaS teams must connect checkout, payment provider webhooks, and subscription state without double-charging, accepting forged webhooks, or losing auditability.

This demo proves: **provider abstraction**, **signature verification**, **idempotent event handling**, and **clear subscription states** — not a full billing platform.

---

## 3. Live demo

**URL:** _(Deploy via Render Blueprint — see render.yaml)_

**Run locally:**

```bash
cp .env.example .env
# Terminal 1
cd backend && pip install -r requirements.txt && uvicorn app.main:app --port 8000
# Terminal 2
cd frontend && npm install && npm run dev
```

Open http://localhost:3000 — use `demo@example.invalid`. Use `fail@demo.invalid` to trigger payment failure in mock mode.

---

## 4. How it works

```text
Plan → Create checkout → Payment provider
  → Signed webhook → Verify signature → Idempotent handler → Subscription status
```

**Subscription states:** `initial` → `checkout_created` → `pending` → `active` | `payment_failed` | `canceled`

---

## 5. Architecture

```text
frontend/          Next.js UI (EN/JP)
backend/
  app/providers/   PaymentProvider — MockProvider (default) | StripeProvider
  app/services/    Subscription orchestration + in-memory stores
  app/api/         REST + webhook endpoints
```

No database in V1 — in-memory state resets on restart.

---

## 6. Design principles

- Mock default for public demo — honest about Stripe adapter separately
- Webhook signature verification on raw body (Stripe mode)
- Duplicate event IDs handled idempotently
- Sanitized public errors — no secret leakage
- Fictional customer data only

---

## 7. Key design decisions

| Decision | Rationale |
|---|---|
| PaymentProvider abstraction | Same UI/API for mock demo and Stripe test mode |
| In-memory stores | V1 proof without unnecessary DB |
| Mock complete-payment endpoint | Lets public demo finish flow without Stripe Dashboard |
| EN/JP static dictionaries | Portfolio bilingual standard without i18n framework |

---

## 8. How to run

See `.env.example`. Key variables:

| Variable | Default | Notes |
|---|---|---|
| `PAYMENT_PROVIDER` | `mock` | Set `stripe` for test mode |
| `STRIPE_SECRET_KEY` | empty | Server-side only |
| `STRIPE_WEBHOOK_SECRET` | empty | For webhook verification |
| `CORS_ORIGINS` | `http://localhost:3000` | Frontend origin |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Frontend → API |

---

## 9. Testing

```bash
cd backend && pytest -v
cd frontend && npm test && npm run lint && npm run build
```

CI: GitHub Actions on push to `main`.

---

## 10. Security and privacy

- No live money, no real card data
- Secrets never committed — `.env.example` only
- Webhook endpoint rejects invalid signatures (Stripe mode)
- Demo emails use `@example.invalid`

---

## Deploy (Render)

1. **New → Blueprint** → connect this repository
2. Confirm actual issued URLs in Render dashboard
3. Set `CORS_ORIGINS`, `APP_BASE_URL`, `NEXT_PUBLIC_API_URL`
4. Redeploy frontend after setting `NEXT_PUBLIC_API_URL` (build-time variable)

For Stripe test mode: add `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, set `PAYMENT_PROVIDER=stripe`.
