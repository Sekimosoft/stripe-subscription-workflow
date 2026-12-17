"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/locale-context";

const start = Date.parse("2026-12-14T15:00:00Z");
const end = Date.parse("2027-02-01T00:00:00Z");

export function PilotInvite() {
  const ja = useLocale().locale === "ja";
  const url = "https://sekimosoft.com" + (ja ? "/ja" : "") + "/dx-pilot";
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      if (time < end) timer = setTimeout(update, Math.min((time < start ? start : end) - time, 2_000_000_000));
    }
    update();
    window.addEventListener("pageshow", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", update);
    };
  }, []);

  return (
    <aside style={{ margin: "24px 0", padding: 20, background: "#edfafa", color: "#10384a", borderRadius: 12, lineHeight: 1.6 }}>
      <div>{ja ? "まずは " : "Try this first. "}{ja ? "模擬契約と請求を確認し、失敗した決済を再試行します。" : "Review a simulated subscription and invoice, then retry a failed payment."}</div>
      <div>{ja ? "サンプルのみを使用し、実際の顧客情報・機密情報・カード情報は入力しないでください。" : "Use sample data only. Never enter real customer details, confidential data or card information."}</div>
      <strong style={{ display: "block", marginTop: 12 }}>{ja ? "このような仕組みを貴社の業務でも活用しませんか？" : "Interested in a solution like this?"}</strong>
      {now !== null && (now >= start && now < end ?
        <a style={{ display: "inline-block", padding: "10px 14px", background: "#075955", color: "white", borderRadius: 8 }} href={url + "#apply"}>
          {ja ? "無料AI・DX診断に申し込む" : "Apply for a Free AI & DX Assessment"}
        </a> :
        <div>{now < start ? (ja ? "募集開始前です。" : "Applications have not opened yet.") : (ja ? "募集は終了しました。" : "Applications have closed.")}
          {ja ? "通常の開発相談は引き続きご利用いただけます。" : "You can still discuss your project with us."}</div>)}
      <a style={{ display: "inline-block", padding: 10, color: "#075955", textDecoration: "underline" }} href={url}>
        {ja ? "モニター募集ページに戻る" : "Back to the Pilot Program"}
      </a>
    </aside>
  );
}
