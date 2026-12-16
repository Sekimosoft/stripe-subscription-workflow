# Stripe Subscription Workflow

## V2 · Stripe Subscription Workflow

Start a sample subscription, change its plan and try a declined payment. Inspect invoices and webhook history. No real charges, card collection or Stripe requests. Use fictional records only. This workspace runs in the browser and persists in localStorage across normal restarts. Tabs must reload after a conflicting edit. Clearing site data removes local records. No account, cross-device sync or shared storage. Export before restoring samples. All rates and timings are calculated from local operations. The separate API walkthrough retains the existing backend and Japanese interface.

### English walkthrough

[Open the sample](https://stripe-subscription-web.onrender.com/) · Mock provider · No charges or real payment details.

1. Use demo@example.invalid or fail@demo.invalid.
2. Create checkout and complete the mock payment.
3. Check the status and event history. Change the email to start over.

Use fictional data only. On a cold start, wait for the service to wake up and retry once. No sign-up required. A declined mock invoice transitions to payment_failed after checkout. Repeating completion for the same session adds no events.

**From plan selection to signed webhook — subscription state you can audit.**

A portfolio demo by [Sekimosoft](https://sekimosoft.com) from the BizDXAI platform.

**Status:** v1.0.1 — Live demo active, Mock provider default  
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

**URL:** https://stripe-subscription-web.onrender.com  
**API:** https://stripe-subscription-api-wp47.onrender.com (health check only — not for client materials)

**Public demo (Mock provider):** No Stripe keys required. Select Pro Monthly → enter `demo@example.invalid` → Create checkout → Complete payment (Mock) → subscription becomes **Active** with `checkout.session.completed` and `invoice.paid` events in the log.

| Scenario | How to trigger | Expected outcome |
|---|---|---|
| Success | Default email → Create checkout → Complete payment (Mock) | State **Active**, webhook events logged |
| Payment failure | Use `fail@demo.invalid` | State **Payment failed** |
| EN / JP | Header language toggle | Localized labels and error messages |

Network errors show a friendly message — raw `Failed to fetch` and `Not Found` are never shown in the UI.

**Stripe adapter:** Set `PAYMENT_PROVIDER=stripe` with test credentials for hosted checkout and real signed webhooks — separate from the public Mock demo.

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

## 4. Screenshots

Synthetic demo data only — fictional emails (`@example.invalid`).

| EN checkout created | EN Active subscription | JP Active subscription |
|---|---|---|
| ![EN checkout](./docs/screenshots/screenshot-en-checkout.png) | ![EN active](./docs/screenshots/screenshot-en-active.png) | ![JP active](./docs/screenshots/screenshot-ja-active.png) |

Regenerate from the live demo:

```bash
npm install -D playwright
npx playwright install chromium
node scripts/capture-screenshots.mjs
```

---

## 5. How it works

```text
Plan → Create checkout → Payment provider
  → Signed webhook → Verify signature → Idempotent handler → Subscription status
```

**Subscription states:** `initial` → `checkout_created` → `pending` → `active` | `payment_failed` | `canceled`

**Webhook handling (Stripe mode):** Raw body signature verification → idempotent event ID store → subscription state update. Mock mode simulates the same event sequence via the in-app complete-payment endpoint.

---

## 6. Architecture

```text
frontend/          Next.js UI (EN/JP)
backend/
  app/providers/   PaymentProvider — MockProvider (default) | StripeProvider
  app/services/    Subscription orchestration + in-memory stores
  app/api/         REST + webhook endpoints
```

No database in V1 — in-memory state resets on restart.

---

## 7. Design principles

- Mock default for public demo — honest about Stripe adapter separately
- Webhook signature verification on raw body (Stripe mode)
- Duplicate event IDs handled idempotently
- Sanitized public errors — no secret leakage
- Fictional customer data only

---

## 8. Key design decisions

| Decision | Rationale |
|---|---|
| PaymentProvider abstraction | Same UI/API for mock demo and Stripe test mode |
| In-memory stores | V1 proof without unnecessary DB |
| Mock complete-payment endpoint | Lets public demo finish flow without Stripe Dashboard |
| EN/JP static dictionaries | Portfolio bilingual standard without i18n framework |

---

## 9. How to run

See `.env.example`. Key variables:

| Variable | Default | Notes |
|---|---|---|
| `PAYMENT_PROVIDER` | `mock` | Set `stripe` for test mode |
| `STRIPE_SECRET_KEY` | empty | Server-side only |
| `STRIPE_WEBHOOK_SECRET` | empty | For webhook verification |
| `CORS_ORIGINS` | `http://localhost:3000` | Frontend origin |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Frontend → API |

---

## 10. Testing

```bash
cd backend && pytest -v
cd frontend && npm test && npm run lint && npm run build
```

CI: GitHub Actions on push to `main`.

---

## 11. Security and privacy

- No live money, no real card data
- Secrets never committed — `.env.example` only
- Webhook endpoint rejects invalid signatures (Stripe mode)
- Demo emails use `@example.invalid`

---

## Deploy (Render)

1. **New → Blueprint** → connect this repository
2. Confirm **actual issued URLs** in Render dashboard (backend may differ from service name — e.g. `stripe-subscription-api-wp47`)
3. Set backend `CORS_ORIGINS` to frontend URL (e.g. `https://stripe-subscription-web.onrender.com`)
4. Set backend `APP_BASE_URL` to frontend URL
5. Set frontend `NEXT_PUBLIC_API_URL` to backend URL (trailing slash is stripped automatically)
6. **Redeploy frontend** after setting `NEXT_PUBLIC_API_URL` (build-time variable)
7. Smoke test: health (`provider: mock`) → checkout → mock payment → Active + events

For Stripe test mode: add `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, set `PAYMENT_PROVIDER=stripe`.
