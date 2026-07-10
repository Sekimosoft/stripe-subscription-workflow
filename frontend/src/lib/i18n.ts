import type { Locale, PlanId, SubscriptionState } from "@/types";

export type { Locale };

export const DEFAULT_LOCALE: Locale = "en";

export type Messages = {
  brand: string;
  title: string;
  description: string;
  stepPlan: string;
  stepCheckout: string;
  stepStatus: string;
  choosePlan: string;
  selectedPlan: string;
  pricePerMonth: string;
  emailLabel: string;
  emailPlaceholder: string;
  createCheckout: string;
  creatingCheckout: string;
  checkoutSession: string;
  customerId: string;
  correlationId: string;
  completePaymentMock: string;
  completingPayment: string;
  refreshStatus: string;
  refreshing: string;
  subscriptionStatus: string;
  eventLog: string;
  noEvents: string;
  eventType: string;
  statusLabel: string;
  provider: string;
  stateInitial: string;
  stateCheckoutCreated: string;
  statePending: string;
  stateActive: string;
  statePaymentFailed: string;
  stateCanceled: string;
  planProMonthly: string;
  errorPrefix: string;
  errMissingPlan: string;
  errMissingEmail: string;
  errMissingCheckout: string;
  errRequestFailed: string;
  errApiConnection: string;
  errNotFound: string;
  footer: string;
  langSwitchLabel: string;
  langEn: string;
  langJa: string;
};

const en: Messages = {
  brand: "Sekimosoft · Portfolio Demo",
  title: "Stripe Subscription Workflow",
  description:
    "Select a plan, create a checkout session, complete payment in mock mode, and review subscription status with signed webhook event handling.",
  stepPlan: "1. Plan selection",
  stepCheckout: "2. Checkout",
  stepStatus: "3. Status and events",
  choosePlan: "Choose a plan",
  selectedPlan: "Selected plan",
  pricePerMonth: "USD {amount}/month",
  emailLabel: "Demo email",
  emailPlaceholder: "demo@example.invalid",
  createCheckout: "Create checkout",
  creatingCheckout: "Creating checkout session…",
  checkoutSession: "Checkout session ID",
  customerId: "Customer ID",
  correlationId: "Correlation ID",
  completePaymentMock: "Complete payment (Mock)",
  completingPayment: "Completing mock payment…",
  refreshStatus: "Refresh status and events",
  refreshing: "Refreshing status…",
  subscriptionStatus: "Subscription status",
  eventLog: "Event log",
  noEvents: "No events yet.",
  eventType: "Type",
  statusLabel: "Status",
  provider: "Provider",
  stateInitial: "Initial",
  stateCheckoutCreated: "Checkout created",
  statePending: "Pending",
  stateActive: "Active",
  statePaymentFailed: "Payment failed",
  stateCanceled: "Canceled",
  planProMonthly: "Pro Monthly",
  errorPrefix: "Error",
  errMissingPlan: "Please select a plan first.",
  errMissingEmail: "Please enter a demo email.",
  errMissingCheckout: "Please create checkout first.",
  errRequestFailed: "Request failed. Please try again.",
  errApiConnection:
    "Unable to connect to the demo API. Please try again after the service starts.",
  errNotFound:
    "The requested resource could not be found. Try refreshing or starting a new checkout.",
  footer:
    "Demo workflow only. Mock provider by default — no API keys. Fictional customer data only.",
  langSwitchLabel: "Language",
  langEn: "EN",
  langJa: "JP",
};

const ja: Messages = {
  brand: "Sekimosoft · ポートフォリオデモ",
  title: "Stripeサブスクリプションワークフロー",
  description:
    "プラン選択、チェックアウト作成、モック決済完了、署名付きWebhookイベント処理を伴うサブスクリプション状態確認までを実行します。",
  stepPlan: "1. プラン選択",
  stepCheckout: "2. チェックアウト",
  stepStatus: "3. ステータスとイベント",
  choosePlan: "プランを選択",
  selectedPlan: "選択中プラン",
  pricePerMonth: "月額 ${amount}",
  emailLabel: "デモ用メール",
  emailPlaceholder: "demo@example.invalid",
  createCheckout: "チェックアウトを作成",
  creatingCheckout: "チェックアウトセッションを作成中…",
  checkoutSession: "チェックアウトセッションID",
  customerId: "顧客ID",
  correlationId: "相関ID",
  completePaymentMock: "決済を完了（モック）",
  completingPayment: "モック決済を完了中…",
  refreshStatus: "ステータスとイベントを再取得",
  refreshing: "ステータスを更新中…",
  subscriptionStatus: "サブスクリプション状態",
  eventLog: "イベントログ",
  noEvents: "イベントはまだありません。",
  eventType: "種別",
  statusLabel: "ステータス",
  provider: "プロバイダ",
  stateInitial: "初期",
  stateCheckoutCreated: "チェックアウト作成済み",
  statePending: "保留中",
  stateActive: "有効",
  statePaymentFailed: "決済失敗",
  stateCanceled: "解約済み",
  planProMonthly: "Pro 月額",
  errorPrefix: "エラー",
  errMissingPlan: "先にプランを選択してください。",
  errMissingEmail: "デモ用メールを入力してください。",
  errMissingCheckout: "先にチェックアウトを作成してください。",
  errRequestFailed: "リクエストに失敗しました。再試行してください。",
  errApiConnection:
    "デモAPIに接続できませんでした。サービス起動後に、もう一度お試しください。",
  errNotFound:
    "要求されたリソースが見つかりませんでした。更新するか、新しいチェックアウトを開始してください。",
  footer: "デモ用ワークフローです。デフォルトはモックプロバイダ（APIキー不要）。",
  langSwitchLabel: "言語",
  langEn: "EN",
  langJa: "JP",
};

const MESSAGES: Record<Locale, Messages> = { en, ja };

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}

export function formatMessage(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template
  );
}

export function labelSubscriptionState(locale: Locale, state: SubscriptionState): string {
  const t = getMessages(locale);
  const map: Record<SubscriptionState, string> = {
    initial: t.stateInitial,
    checkout_created: t.stateCheckoutCreated,
    pending: t.statePending,
    active: t.stateActive,
    payment_failed: t.statePaymentFailed,
    canceled: t.stateCanceled,
  };
  return map[state];
}

export function labelPlan(locale: Locale, planId: PlanId): string {
  const t = getMessages(locale);
  if (planId === "pro_monthly") return t.planProMonthly;
  return planId;
}

export const DEMO_EMAIL = "demo@example.invalid";
