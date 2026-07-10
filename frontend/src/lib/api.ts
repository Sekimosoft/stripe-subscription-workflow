import type {
  CheckoutCreateRequest,
  CheckoutCreateResponse,
  CompletePaymentResponse,
  EventsResponse,
  SubscriptionStatusResponse,
} from "@/types";
import type { Locale, Messages } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n";

const RAW_API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const API_BASE = normalizeApiBaseUrl(RAW_API_BASE);

export function normalizeApiBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

export function joinApiPath(base: string, path: string): string {
  return `${normalizeApiBaseUrl(base)}${path}`;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isNetworkFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err instanceof TypeError ||
    /failed to fetch|networkerror|load failed/i.test(err.message)
  );
}

function isNotFoundError(message: string, status?: number): boolean {
  return status === 404 || /^not found$/i.test(message.trim());
}

export function formatApiError(err: unknown, locale: Locale, t?: Messages): string {
  const messages = t ?? getMessages(locale);
  if (err instanceof ApiError) {
    if (isNotFoundError(err.message, err.status)) return messages.errNotFound;
    return err.message || messages.errRequestFailed;
  }
  if (isNetworkFailure(err)) return messages.errApiConnection;
  if (err instanceof Error) return err.message || messages.errRequestFailed;
  return messages.errRequestFailed;
}

async function parseError(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data.detail === "string") return data.detail;
    if (data.detail && typeof data.detail.error === "string") return data.detail.error;
    if (typeof data.error === "string") return data.error;
    if (typeof data.message === "string") return data.message;
  } catch {
    const text = await response.text().catch(() => "");
    if (text) return text;
  }
  return fallback;
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(joinApiPath(API_BASE, path), init);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw err;
  }
}

export async function createCheckoutSession(
  payload: CheckoutCreateRequest
): Promise<CheckoutCreateResponse> {
  const response = await apiFetch("/api/v1/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new ApiError(await parseError(response, "Failed to create checkout session."), response.status);
  }

  return response.json();
}

export async function completePaymentMock(sessionId: string): Promise<CompletePaymentResponse> {
  const response = await apiFetch("/api/v1/mock/complete-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId }),
  });

  if (!response.ok) {
    throw new ApiError(await parseError(response, "Failed to complete payment."), response.status);
  }

  return response.json();
}

export async function fetchSubscriptionStatus(customerId: string): Promise<SubscriptionStatusResponse> {
  const response = await apiFetch(`/api/v1/subscription/${encodeURIComponent(customerId)}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new ApiError(await parseError(response, "Failed to fetch subscription status."), response.status);
  }

  return response.json();
}

export async function fetchEventLog(customerId: string): Promise<EventsResponse> {
  const response = await apiFetch(`/api/v1/events/${encodeURIComponent(customerId)}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new ApiError(await parseError(response, "Failed to fetch event log."), response.status);
  }

  return response.json();
}

export function getApiBaseUrl(): string {
  return API_BASE;
}
