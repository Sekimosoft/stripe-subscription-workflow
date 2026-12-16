import {useCopy} from "@/lib/workspace-ja";
import { useState, useEffect, type ReactNode } from "react";
export const id = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export const pretty = (x: unknown) => JSON.stringify(x, null, 2);
export const pct = (count: number, total: number) =>
  total ? ((100 * count) / total).toFixed(1) + "%" : "—";
export const duration = (start: number) =>
  Math.max(0, performance.now() - start);
export function useStore<T>(key: string, seed: () => T) {
  const tr=useCopy();
  const [state, set] = useState<T | null>(null),
    [error, err] = useState(""),
    [notice, msg] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      const first = seed();
      const v = raw === null ? first : JSON.parse(raw);
      if (
        !v ||
        Object.keys(first as object).some(
          (k) =>
            !(k in v) ||
            Array.isArray(v[k]) !== Array.isArray(first[k as keyof T]),
        )
      )
        throw Error();
      if (raw === null) localStorage.setItem(key, JSON.stringify(first));
      set(v);
    } catch {
      err(
        "Storage unavailable or invalid. Enable site storage or restore samples.",
      );
    }
  }, [key, seed]);
  function save(v: T, message: string, reset = false) {
    try {
      if (!reset && JSON.stringify(state) !== localStorage.getItem(key))
        throw Error(
          "Another tab changed this workspace. Reload before saving.",
        );
      localStorage.setItem(key, JSON.stringify(v));
      set(v);
      err("");
      msg(message);
      return true;
    } catch (e) {
      err(e instanceof Error && e.message === "Another tab changed this workspace. Reload before saving."
        ? e.message : "Save failed");
      msg("");
      return false;
    }
  }
  function fail(reason: string) {
    err(reason);
    msg("");
  }
  const panel = (
    <div className="bar feedback">
      <button
        className="light"
        onClick={() => {
          if (
            confirm(tr("Replace this workspace and history with sample data?")) &&
            save(seed(), "Samples restored", true)
          )
            location.reload();
        }}
      >
        {tr("Restore samples")} </button>
      {error ? <b role="alert">{tr(error)}</b> : <b role="status">{tr(state ? notice : "Loading saved data…")}</b>}
    </div>
  );
  return { state, save, fail, panel };
}
export function Metrics({ items }: { items: Record<string, ReactNode> }) {
  const tr=useCopy();
  return (
    <div className="metrics">
      {Object.entries(items).map(([key, v]) => (
        <article key={key}>
          {tr(key)}
          <b>{v}</b>
        </article>
      ))}
    </div>
  );
}
export function Field({
  label,
  value,
  set,
  options,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
  options?: readonly string[];
}) {
  const tr=useCopy();
  return (
    <label>
      {tr(label)}
      {options ? (
        <select value={value} onChange={(e) => set(e.target.value)}>
          {options.map((o) => (
            <option key={o} value={o}>{tr(o)}</option>
          ))}
        </select>
      ) : (
        <input value={value} onChange={(e) => set(e.target.value)} />
      )}
    </label>
  );
}
export function csvCell(v: unknown) {
  const s = typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
  return (
    '"' +
    (/^[\s\u0000]*[=+@-]|^[\r\t\n]/.test(s) ? "'" : "") +
    s.replaceAll('"', '""') +
    '"'
  );
}
export function Exports<T extends object>({
  rows,
  name,
}: {
  rows: T[];
  name: string;
}) {
  const tr=useCopy();
  function download(format: string) {
    const fields = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
    const body =
      format === "json"
        ? pretty(rows)
        : "\uFEFF" +
          [fields, ...rows.map((r) => fields.map((k) => r[k as keyof T]))]
            .map((row) => row.map(csvCell).join(","))
            .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([body], {
        type: format === "json" ? "application/json" : "text/csv;charset=utf-8",
      }),
    );
    a.download = name + "." + format;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  return (
    <div className="bar">
      <span aria-live="polite">{rows.length ? <>{rows.length} {tr("records")}</> : tr("No matching records.")}</span>
      {["csv", "json"].map((f) => (
        <button
          key={f}
          disabled={!rows.length}
          className="light"
          onClick={() => download(f)}
        >
          {tr("Export")} {f.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
