"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";

const STORAGE_KEY = "portfolio-locale";

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const lang=new URLSearchParams(location.search).get("lang");
    let stored=lang;
    if (lang !== "ja" && lang !== "en") {
      try { stored=localStorage.getItem(STORAGE_KEY); } catch { stored=null; }
    }
    if (stored === "en" || stored === "ja") {
      setLocaleState(stored);
    }
  }, []);

  function setLocale(next: Locale) {
    setLocaleState(next);
    const url=new URL(window.location.href); url.searchParams.set("lang",next); window.history.replaceState(window.history.state,"",url);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* URL retains the selection */ }
  }

  useEffect(() => {
    if (locale !== "ja") return;
    const fields = new Set<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>();
    function validate(event: Event) {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) return;
      if (fields.delete(field)) field.setCustomValidity("");
      if (event.type !== "invalid" || field.validity.customError) return;
      const validity = field.validity;
      field.setCustomValidity(validity.valueMissing
        ? field.type === "checkbox" ? "この項目にチェックを入れてください。"
          : field instanceof HTMLSelectElement ? "項目を選択してください。" : "この項目を入力してください。"
        : field.type === "email" ? "正しいメールアドレスを入力してください。"
        : field.type === "url" ? "https:// などから始まる完全なURLを入力してください。"
        : field.type === "number" ? "指定範囲内の有効な数値を入力してください。"
        : "入力内容と形式を確認してください。");
      fields.add(field);
    }
    function clear() {
      fields.forEach(field => field.setCustomValidity(""));
      fields.clear();
    }
    document.addEventListener("invalid", validate, true);
    document.addEventListener("input", validate, true);
    document.addEventListener("change", validate, true);
    document.addEventListener("reset", clear, true);
    return () => {
      clear();
      document.removeEventListener("invalid", validate, true);
      document.removeEventListener("input", validate, true);
      document.removeEventListener("change", validate, true);
      document.removeEventListener("reset", clear, true);
    };
  }, [locale]);
  useEffect(()=>{document.documentElement.lang=locale},[locale]);
  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return ctx;
}
