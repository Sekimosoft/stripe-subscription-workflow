"use client";

import { getMessages, labelPlan, labelSubscriptionState } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { colors, statusColor, wrapText } from "@/lib/theme";
import type { SubscriptionStatusResponse } from "@/types";

type SubscriptionStatusPanelProps = {
  status: SubscriptionStatusResponse | null;
};

export function SubscriptionStatusPanel({ status }: SubscriptionStatusPanelProps) {
  const { locale } = useLocale();
  const t = getMessages(locale);

  if (!status) {
    return (
      <div style={{ color: colors.muted, fontSize: "0.9375rem" }}>
        {t.statusLabel}: {labelSubscriptionState(locale, "initial")}
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: "0.45rem" }}>
      <h3 style={{ margin: 0, fontSize: "1rem" }}>{t.subscriptionStatus}</h3>
      <p style={{ margin: 0, ...wrapText }}>
        <span style={{ color: colors.muted }}>{t.statusLabel}: </span>
        <span style={{ color: statusColor(status.state), fontWeight: 600 }}>
          {labelSubscriptionState(locale, status.state)}
        </span>
      </p>
      <p style={{ margin: 0, ...wrapText }}>
        <span style={{ color: colors.muted }}>{t.selectedPlan}: </span>
        <span>{labelPlan(locale, status.planId)}</span>
      </p>
      <p style={{ margin: 0, ...wrapText }}>
        <span style={{ color: colors.muted }}>{t.customerId}: </span>
        <span>{status.customerId}</span>
      </p>
      <p style={{ margin: 0, ...wrapText }}>
        <span style={{ color: colors.muted }}>{t.emailLabel}: </span>
        <span>{status.email}</span>
      </p>
      <p style={{ margin: 0, ...wrapText }}>
        <span style={{ color: colors.muted }}>{t.provider}: </span>
        <span>{status.provider}</span>
      </p>
    </div>
  );
}
