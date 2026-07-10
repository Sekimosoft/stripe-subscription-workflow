import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  formatMessage,
  getMessages,
  labelPlan,
  labelSubscriptionState,
} from "@/lib/i18n";

describe("i18n", () => {
  it("uses English as default locale", () => {
    expect(DEFAULT_LOCALE).toBe("en");
  });

  it("returns localized title in both locales", () => {
    expect(getMessages("en").title).toBe("Stripe Subscription Workflow");
    expect(getMessages("ja").title).toBe("Stripeサブスクリプションワークフロー");
  });

  it("formats template variables", () => {
    const text = formatMessage(getMessages("en").pricePerMonth, { amount: 29 });
    expect(text).toBe("USD 29/month");
  });

  it("labels subscription states for EN/JP", () => {
    expect(labelSubscriptionState("en", "active")).toBe("Active");
    expect(labelSubscriptionState("ja", "payment_failed")).toBe("決済失敗");
  });

  it("labels plan names", () => {
    expect(labelPlan("en", "pro_monthly")).toBe("Pro Monthly");
    expect(labelPlan("ja", "pro_monthly")).toBe("Pro 月額");
  });
});
