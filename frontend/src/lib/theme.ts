import type { CSSProperties } from "react";
import type { SubscriptionState } from "@/types";

export const colors = {
  bg: "#0f1419",
  surface: "#1a2332",
  surfaceAlt: "#243044",
  border: "#2d3a4f",
  text: "#e8edf4",
  muted: "#8b9cb3",
  accent: "#3b82f6",
  accentHover: "#2563eb",
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#ef4444",
};

export const layout: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    width: "100%",
    background: `linear-gradient(160deg, ${colors.bg} 0%, #121a24 50%, ${colors.bg} 100%)`,
    color: colors.text,
    fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
  },
  container: {
    width: "100%",
    maxWidth: 960,
    minWidth: 0,
    margin: "0 auto",
    padding: "2rem clamp(1rem, 3vw, 1.25rem) 4rem",
    boxSizing: "border-box",
  },
  card: {
    width: "100%",
    minWidth: 0,
    maxWidth: "100%",
    background: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: 12,
    padding: "1.5rem",
    boxSizing: "border-box",
  },
};

export const wrapText: CSSProperties = {
  overflowWrap: "anywhere",
  wordBreak: "break-word",
};

export const inputStyle: CSSProperties = {
  width: "100%",
  padding: "0.625rem 0.75rem",
  borderRadius: 8,
  border: `1px solid ${colors.border}`,
  background: colors.surfaceAlt,
  color: colors.text,
  fontSize: "0.9375rem",
  boxSizing: "border-box",
};

export const labelStyle: CSSProperties = {
  display: "block",
  marginBottom: "0.375rem",
  fontSize: "0.875rem",
  color: colors.muted,
};

export const buttonPrimary: CSSProperties = {
  padding: "0.625rem 1.25rem",
  borderRadius: 8,
  border: "none",
  background: colors.accent,
  color: "#fff",
  fontWeight: 600,
  cursor: "pointer",
  fontSize: "0.9375rem",
};

export const buttonSecondary: CSSProperties = {
  padding: "0.625rem 1.25rem",
  borderRadius: 8,
  border: `1px solid ${colors.border}`,
  background: "transparent",
  color: colors.text,
  fontWeight: 600,
  cursor: "pointer",
  fontSize: "0.9375rem",
};

export function statusColor(state: SubscriptionState): string {
  if (state === "active") return colors.success;
  if (state === "payment_failed" || state === "canceled") return colors.danger;
  if (state === "pending" || state === "checkout_created") return colors.warning;
  return colors.muted;
}
