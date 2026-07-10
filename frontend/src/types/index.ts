export type Locale = "en" | "ja";

export type SubscriptionState =
  | "initial"
  | "checkout_created"
  | "pending"
  | "active"
  | "payment_failed"
  | "canceled";

export type PlanId = "pro_monthly";

export type PlanOption = {
  id: PlanId;
  amountUsd: number;
  interval: "month";
};

export type CheckoutCreateRequest = {
  email: string;
  planId: PlanId;
  locale: Locale;
};

export type CheckoutCreateResponse = {
  executionId: string;
  correlationId: string;
  customerId: string;
  planId: PlanId;
  state: SubscriptionState;
  sessionId: string;
  checkoutUrl: string;
};

export type CompletePaymentResponse = {
  executionId: string;
  correlationId: string;
  customerId: string;
  state: SubscriptionState;
  appliedEventIds: string[];
};

export type SubscriptionEvent = {
  id: string;
  type: string;
  state: SubscriptionState;
  createdAt: string;
};

export type SubscriptionStatusResponse = {
  customerId: string;
  email: string;
  planId: PlanId;
  state: SubscriptionState;
  sessionId: string;
  provider: string;
  correlationId: string;
  events: SubscriptionEvent[];
};

export type EventsResponse = {
  customerId: string;
  events: SubscriptionEvent[];
};
