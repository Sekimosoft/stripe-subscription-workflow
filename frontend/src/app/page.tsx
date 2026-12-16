"use client";
import { useState } from "react";
import { HomePage } from "@/components/HomePage";
import { useLocale } from "@/lib/locale-context";
import { LanguageToggle } from "@/components/LanguageToggle";
import Workspace from "./Workspace";
import "./workbench.css";

export default function Page() {
  const { locale } = useLocale();
  const [classic, setClassic] = useState(false);
  if (locale === "ja" || classic)
    return (
      <>
        <div className="bench">
          <button onClick={() => setClassic(false)} hidden={locale === "ja"}>
            ← Business workspace
          </button>
        </div>
        <HomePage />
      </>
    );
  return (
    <main className="bench">
      <nav>
        <b>
          <span className="logo">S</span> Sekimosoft / Operations
        </b>
        <div className="bar">
          <button className="light" onClick={() => setClassic(true)}>
            API walkthrough
          </button>
          <LanguageToggle />
        </div>
      </nav>
      <header>
        <small>INTERACTIVE DEMO　 /　 V2</small>
        <h1>Stripe Subscription Workflow</h1>
        <p>
          Start a sample subscription, change its plan and try a declined
          payment. Inspect invoices and webhook history.
        </p>
        <div className="bar">
          <strong>Synthetic data only</strong>
          <strong>Mock payments</strong>
          <strong>Browser-local storage</strong>
        </div>
      </header>
      <p className="hint">
        Use fictional data only. Local changes survive a normal browser restart
        on this device. Clearing site data or closing a private session removes
        them. No shared database or sync. The API walkthrough is separate. No
        real charges, card collection or Stripe requests.
      </p>
      <Workspace />
      <footer>
        <a href="https://sekimosoft.com/">← Back to Sekimosoft</a>
        <a href="https://github.com/Sekimosoft/stripe-subscription-workflow">
          GitHub ↗
        </a>
        <a href="https://sekimosoft.com/contact/project">
          Discuss Your Project →
        </a>
      </footer>
    </main>
  );
}
