"use client";

import { PilotInvite } from "@/components/PilotInvite";
import {useCopy} from "@/lib/workspace-ja";
import { useMemo, useState } from "react";
import { CheckoutForm } from "@/components/CheckoutForm";
import { EventLogPanel } from "@/components/EventLogPanel";
import { LanguageToggle } from "@/components/LanguageToggle";
import { PlanSelector } from "@/components/PlanSelector";
import { SubscriptionStatusPanel } from "@/components/SubscriptionStatusPanel";
import {
  completePaymentMock,
  createCheckoutSession,
  fetchEventLog,
  fetchSubscriptionStatus,
  formatApiError,
} from "@/lib/api";
import { DEMO_EMAIL, getMessages } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { colors, layout } from "@/lib/theme";
import type {
  CheckoutCreateResponse,
  PlanId,
  PlanOption,
  SubscriptionEvent,
  SubscriptionStatusResponse,
} from "@/types";

const PLANS: PlanOption[] = [{ id: "pro_monthly", amountUsd: 29, interval: "month" }];

export function HomePage() {
  const tr=useCopy();
  const { locale } = useLocale();
  const t = getMessages(locale);

  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>("pro_monthly");
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [checkout, setCheckout] = useState<CheckoutCreateResponse | null>(null);
  const [status, setStatus] = useState<SubscriptionStatusResponse | null>(null);
  const [events, setEvents] = useState<SubscriptionEvent[]>([]);
  const [error, setError] = useState("");

  const [loadingCreate, setLoadingCreate] = useState(false);
  const [loadingComplete, setLoadingComplete] = useState(false);
  const [loadingRefresh, setLoadingRefresh] = useState(false);

  const loadingAny = loadingCreate || loadingComplete || loadingRefresh;

  const statusForPanel = useMemo<SubscriptionStatusResponse | null>(() => {
    if (status) return status;
    if (checkout) {
      return {
        customerId: checkout.customerId,
        email,
        planId: checkout.planId,
        state: checkout.state,
        sessionId: checkout.sessionId,
        provider: "mock",
        correlationId: checkout.correlationId,
        events: [],
      };
    }
    return null;
  }, [checkout, email, status]);

  async function refreshStatusAndEvents(customerId?: string) {
    const effectiveCustomerId = customerId ?? checkout?.customerId;
    if (!effectiveCustomerId) {
      setError(t.errMissingCheckout);
      return;
    }
    setLoadingRefresh(true);
    setError("");
    try {
      const [statusResponse, eventResponse] = await Promise.all([
        fetchSubscriptionStatus(effectiveCustomerId),
        fetchEventLog(effectiveCustomerId),
      ]);
      setStatus(statusResponse);
      setEvents(eventResponse.events);
    } catch (err) {
      setError(`${t.errorPrefix}: ${formatApiError(err, locale, t)}`);
    } finally {
      setLoadingRefresh(false);
    }
  }

  async function handleCreateCheckout() {
    if (!selectedPlanId) {
      setError(t.errMissingPlan);
      return;
    }
    if (!email.trim()) {
      setError(t.errMissingEmail);
      return;
    }
    setCheckout(null);
    setStatus(null);
    setEvents([]);
    setLoadingCreate(true);
    setError("");
    try {
      const created = await createCheckoutSession({
        email: email.trim(),
        planId: selectedPlanId,
        locale,
      });
      setCheckout(created);
      setStatus(null);
      setEvents([]);
      await refreshStatusAndEvents(created.customerId);
    } catch (err) {
      setError(`${t.errorPrefix}: ${formatApiError(err, locale, t)}`);
    } finally {
      setLoadingCreate(false);
    }
  }

  async function handleCompletePaymentMock() {
    if (!checkout) {
      setError(t.errMissingCheckout);
      return;
    }
    setLoadingComplete(true);
    setError("");
    try {
      await completePaymentMock(checkout.sessionId);
      await refreshStatusAndEvents(checkout.customerId);
    } catch (err) {
      setError(`${t.errorPrefix}: ${formatApiError(err, locale, t)}`);
    } finally {
      setLoadingComplete(false);
    }
  }

  return (
    <main style={layout.page}>
      <div style={layout.container}>
        <header style={{ marginBottom: "2rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "1rem",
              flexWrap: "wrap",
              marginBottom: "0.5rem",
            }}
          >
            <p style={{ color: colors.accent, fontWeight: 600, margin: 0, fontSize: "0.875rem" }}>
              {t.brand}
            </p>
            <LanguageToggle />
          </div>

          <h1 style={{ margin: "0 0 0.75rem", fontSize: "clamp(1.75rem, 4vw, 2.25rem)" }}>
            {t.title}
          </h1>
          <p style={{ color: colors.muted, margin: 0, maxWidth: 700, lineHeight: 1.6 }}>
            {t.description}
          </p>
        </header>
        {(
          <aside className="demoGuide" aria-label={tr("Sample instructions")}>
            <strong>{tr("Mock provider · No charges or real payment details.")}</strong>
            <p>{tr("Try it in 3 steps · No sign-up required")}</p>
            <ol><li>{tr("Use demo@example.invalid or fail@demo.invalid.")}</li><li>{tr("Create checkout and complete the mock payment.")}</li><li>{tr("Check the status and event history. Change the email to start over.")}</li></ol>
            <div role="status">{tr(loadingAny ? "Working… The sample service may take a minute to start." : error ? "If the service is starting, wait a moment and retry." : "Use fictional data only.")}</div>
          </aside>
        )}

        <div style={{ display: "grid", gap: "1.5rem", minWidth: 0, maxWidth: "100%" }}>
          <section style={layout.card}>
            <h2 style={{ margin: "0 0 1rem", fontSize: "1.125rem" }}>{t.stepPlan}</h2>
            <PlanSelector
              plans={PLANS}
              selectedPlanId={selectedPlanId}
              onSelectPlan={(planId) => {
                setSelectedPlanId(planId);
                setCheckout(null);
                setStatus(null);
                setEvents([]);
                setError("");
              }}
            />
          </section>

          <section style={layout.card}>
            <h2 style={{ margin: "0 0 1rem", fontSize: "1.125rem" }}>{t.stepCheckout}</h2>
            <CheckoutForm
              email={email}
              onEmailChange={(value) => {
                setEmail(value);
                setCheckout(null);
                setStatus(null);
                setEvents([]);
                setError("");
              }}
              selectedPlanId={selectedPlanId}
              checkout={checkout}
              loadingCreate={loadingCreate}
              loadingComplete={loadingComplete}
              loadingRefresh={loadingRefresh}
              actionDisabled={loadingAny}
              onCreateCheckout={() => void handleCreateCheckout()}
              onCompletePaymentMock={() => void handleCompletePaymentMock()}
              onRefresh={() => void refreshStatusAndEvents()}
            />
          </section>

          <section style={layout.card}>
            <h2 style={{ margin: "0 0 1rem", fontSize: "1.125rem" }}>{t.stepStatus}</h2>
            <div style={{ display: "grid", gap: "1.25rem" }}>
              <SubscriptionStatusPanel status={statusForPanel} />
              <EventLogPanel events={events} />
            </div>
          </section>
        </div>

        {loadingAny && (
          <p style={{ marginTop: "1rem", marginBottom: 0, color: colors.muted }}>
            {loadingCreate ? t.creatingCheckout : loadingComplete ? t.completingPayment : t.refreshing}
          </p>
        )}
        {error && (
          <p style={{ marginTop: "1rem", marginBottom: 0, color: colors.danger }} role="alert">
            {tr(error)}
          </p>
        )}

        {(
          <nav className="demoLinks" aria-label={tr("Project resources")}>
            <span>{tr("Technology Stack · Next.js, TypeScript, Python, FastAPI")}</span>
            <a href="https://github.com/Sekimosoft/stripe-subscription-workflow">GitHub</a>
            <a href={locale==="ja"?"https://sekimosoft.com/ja":"https://sekimosoft.com/"}>{tr("Back to Sekimosoft")}</a>
            <a href={locale==="ja"?"https://sekimosoft.com/ja/contact/project":"https://sekimosoft.com/contact/project"}>{tr("Discuss Your Project")}</a>
          </nav>
        )}
        <PilotInvite />
        <footer style={{ marginTop: "2.5rem", color: colors.muted, fontSize: "0.875rem" }}>
          {t.footer}
        </footer>
      </div>
    </main>
  );
}
