"use client";

import { getMessages, labelSubscriptionState } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { colors, wrapText } from "@/lib/theme";
import type { SubscriptionEvent } from "@/types";

type EventLogPanelProps = {
  events: SubscriptionEvent[];
};

export function EventLogPanel({ events }: EventLogPanelProps) {
  const { locale } = useLocale();
  const t = getMessages(locale);

  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      <h3 style={{ margin: 0, fontSize: "1rem" }}>{t.eventLog}</h3>
      {events.length === 0 ? (
        <p style={{ margin: 0, color: colors.muted }}>{t.noEvents}</p>
      ) : (
        <div style={{ display: "grid", gap: "0.6rem" }}>
          {events.map((event) => (
            <div
              key={event.id}
              style={{
                border: `1px solid ${colors.border}`,
                borderRadius: 8,
                background: colors.surfaceAlt,
                padding: "0.65rem 0.75rem",
                display: "grid",
                gap: "0.3rem",
              }}
            >
              <p style={{ margin: 0, ...wrapText }}>
                <span style={{ color: colors.muted }}>{t.statusLabel}: </span>
                <strong>{labelSubscriptionState(locale, event.state)}</strong>
              </p>
              <p style={{ margin: 0, ...wrapText }}>
                <span style={{ color: colors.muted }}>{t.eventType}: </span>
                {event.type}
              </p>
              <p style={{ margin: 0, color: colors.muted, fontSize: "0.82rem" }}>{new Date(event.createdAt).toLocaleString(locale === "en" ? "en-US" : "ja-JP", { timeZone: "UTC" })} UTC</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
