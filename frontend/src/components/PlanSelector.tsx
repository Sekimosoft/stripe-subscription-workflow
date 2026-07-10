"use client";

import { formatMessage, getMessages, labelPlan } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { colors } from "@/lib/theme";
import type { PlanId, PlanOption } from "@/types";

type PlanSelectorProps = {
  plans: PlanOption[];
  selectedPlanId: PlanId | null;
  onSelectPlan: (planId: PlanId) => void;
};

export function PlanSelector({ plans, selectedPlanId, onSelectPlan }: PlanSelectorProps) {
  const { locale } = useLocale();
  const t = getMessages(locale);

  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <h3 style={{ margin: 0, fontSize: "1rem" }}>{t.choosePlan}</h3>
      <div style={{ display: "grid", gap: "0.75rem" }}>
        {plans.map((plan) => {
          const selected = selectedPlanId === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => onSelectPlan(plan.id)}
              style={{
                textAlign: "left",
                width: "100%",
                background: selected ? colors.surfaceAlt : colors.surface,
                border: `1px solid ${selected ? colors.accent : colors.border}`,
                borderRadius: 10,
                color: colors.text,
                padding: "0.875rem 1rem",
                cursor: "pointer",
              }}
            >
              <p style={{ margin: 0, fontWeight: 600 }}>
                {labelPlan(locale, plan.id)}{" "}
                <span style={{ color: colors.muted, fontWeight: 400 }}>
                  ({formatMessage(t.pricePerMonth, { amount: plan.amountUsd })})
                </span>
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
