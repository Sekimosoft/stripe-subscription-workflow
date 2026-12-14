"use client";

import { useMemo } from "react";
import { getMessages, labelPlan, labelSubscriptionState } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { buttonPrimary, buttonSecondary, colors, inputStyle } from "@/lib/theme";
import type { CheckoutCreateResponse, PlanId } from "@/types";

type CheckoutFormProps = {
  email: string;
  onEmailChange: (value: string) => void;
  selectedPlanId: PlanId | null;
  checkout: CheckoutCreateResponse | null;
  loadingCreate: boolean;
  loadingComplete: boolean;
  loadingRefresh: boolean;
  actionDisabled?: boolean;
  onCreateCheckout: () => void;
  onCompletePaymentMock: () => void;
  onRefresh: () => void;
};

export function CheckoutForm({
  email,
  onEmailChange,
  selectedPlanId,
  checkout,
  loadingCreate,
  loadingComplete,
  loadingRefresh,
  actionDisabled = false,
  onCreateCheckout,
  onCompletePaymentMock,
  onRefresh,
}: CheckoutFormProps) {
  const { locale } = useLocale();
  const t = getMessages(locale);

  const selectedPlanText = useMemo(() => {
    if (!selectedPlanId) return "-";
    return labelPlan(locale, selectedPlanId);
  }, [selectedPlanId, locale]);

  return (
    <div style={{ display: "grid", gap: "0.85rem" }}>
      <label style={{ display: "grid", gap: "0.35rem" }}>
        <span style={{ color: colors.muted, fontSize: "0.875rem" }}>{t.emailLabel}</span>
        <input
          type="email" disabled={actionDisabled}
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder={t.emailPlaceholder}
          style={inputStyle}
        />
      </label>

      <p style={{ margin: 0, color: colors.muted, fontSize: "0.875rem" }}>
        {t.selectedPlan}: {selectedPlanText}
      </p>

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={onCreateCheckout}
          disabled={actionDisabled || loadingCreate || !selectedPlanId}
          style={{
            ...buttonPrimary,
            opacity: actionDisabled || loadingCreate || !selectedPlanId ? 0.6 : 1,
          }}
        >
          {loadingCreate ? t.creatingCheckout : t.createCheckout}
        </button>

        <button
          type="button"
          onClick={onCompletePaymentMock}
          disabled={actionDisabled || loadingComplete || !checkout}
          style={{
            ...buttonPrimary,
            opacity: actionDisabled || loadingComplete || !checkout ? 0.6 : 1,
          }}
        >
          {loadingComplete ? t.completingPayment : t.completePaymentMock}
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={actionDisabled || loadingRefresh || !checkout}
          style={{
            ...buttonSecondary,
            opacity: actionDisabled || loadingRefresh || !checkout ? 0.6 : 1,
          }}
        >
          {loadingRefresh ? t.refreshing : t.refreshStatus}
        </button>
      </div>

      {checkout && (
        <div
          style={{
            display: "grid",
            gap: "0.45rem",
            border: `1px solid ${colors.border}`,
            borderRadius: 10,
            padding: "0.75rem",
            background: colors.surfaceAlt,
          }}
        >
          <p style={{ margin: 0, fontSize: "0.875rem", color: colors.muted }}>
            {t.checkoutSession}: <span style={{ color: colors.text }}>{checkout.sessionId}</span>
          </p>
          <p style={{ margin: 0, fontSize: "0.875rem", color: colors.muted }}>
            {t.customerId}: <span style={{ color: colors.text }}>{checkout.customerId}</span>
          </p>
          <p style={{ margin: 0, fontSize: "0.875rem", color: colors.muted }}>
            {t.correlationId}: <span style={{ color: colors.text }}>{checkout.correlationId}</span>
          </p>
          <p style={{ margin: 0, fontSize: "0.875rem", color: colors.muted }}>
            {locale === "en" ? "Initial checkout status" : t.statusLabel}:{" "}
            <span style={{ color: colors.text }}>{labelSubscriptionState(locale, checkout.state)}</span>
          </p>
        </div>
      )}
    </div>
  );
}
