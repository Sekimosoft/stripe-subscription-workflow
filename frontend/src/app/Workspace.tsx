"use client";
import {useCopy} from "@/lib/workspace-ja";
import { useState } from "react";
import { Exports, Field, Metrics, pretty, useStore, id } from "./kit";
import { seed, summary, money, transact, type Book } from "./engine";
export default function Workspace() {
  const tr=useCopy();
  const { state, save, fail, panel } = useStore("billing.v2", seed);
  const [contact, choose] = useState(""),
    [plan, pick] = useState(""),
    [outcome, change] = useState("Success"),
    [search, query] = useState(""),
    [page, tab] = useState("Subscriptions"),
    [choices, assign] = useState<Record<string, string>>({});
  if (!state) return panel;
  const b: Book = state;
  const { plans, customers, subs, invoices, events } = b;
  const stats = summary(b);
  const available = customers.filter(
    (c) => !subs.some((s) => s.customer === c.id && !s.canceled),
  );
  const customer = (k: string) => customers.find((c) => c.id === k)!.name;
  const offer = (k: string) => plans.find((p) => p.id === k)!;
  const selected =
    available.find((c) => c.id === contact)?.id ?? available[0]?.id ?? "";
  const activePlan = offer(plan)?.id ?? plans[0]?.id ?? "";
  function action(
    kind: Parameters<typeof transact>[1],
    target: string,
    price: string,
  ) {
    try {
      const denied =
        outcome === "Declined" && kind !== "retry" && kind !== "cancel";
      const result = transact(b, kind, target, price, denied);
      if (
        save(
          result,
          denied
            ? "Payment declined · retry the open invoice"
            : {
                start: "Subscription started",
                change: "Plan changed",
                cancel: "Subscription canceled",
                retry: "Payment received",
              }[kind],
        )
      ) {
        change("Success");
        query("");
        tab("Subscriptions");
        assign({});
      }
    } catch (e) {
      fail((e as Error).message);
    }
  }
  function planPicker(
    value: string,
    set: (v: string) => void,
    label: string,
    skip = "",
  ) {
    return (
      <label>
        {tr(label)}
        <select value={value} onChange={(e) => set(e.target.value)}>
          {plans
            .filter((p) => p.id !== skip)
            .map((p) => (
              <option value={p.id} key={p.id}>
                {p.name} · {money(p.cents)} / {tr(p.cycle)}
              </option>
            ))}
        </select>
      </label>
    );
  }
  const matches = (r: object) =>
    pretty(r).toLowerCase().includes(search.toLowerCase());
  const contracts = subs
    .map((s) => ({
      ...s,
      company: customer(s.customer),
      product: offer(s.plan).name,
    }))
    .filter(matches);
  const bills = invoices
    .map((i) => ({ ...i, company: customer(i.customer) }))
    .filter(matches);
  const hooks = events
    .map((e) => ({
      ...e,
      company: customer(subs.find((s) => s.id === e.sub)!.customer),
    }))
    .filter(matches);
  function editor(isPlan: boolean, k = "") {
    const item = customers.find((c) => c.id === k),
      product = plans.find((p) => p.id === k);
    const used = isPlan
      ? subs.some((s) => s.plan === k) || invoices.some((i) => i.plan === k)
      : subs.some((s) => s.customer === k);
    const list = isPlan ? "plans" : "customers";
    return (
      <form
        key={k || list}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const name = String(data.get("name")).trim();
          if (
            !name ||
            b[list].some(
              (x) => x.id !== k && x.name.toLowerCase() === name.toLowerCase(),
            )
          )
            return fail("Provide a unique name");
          const newId = k || id();
          let next: Book;
          if (isPlan) {
            const cents = used
                ? product!.cents
                : Math.round(Number(data.get("price")) * 100),
              cycle = used ? product!.cycle : String(data.get("cycle"));
            if (!Number.isSafeInteger(cents) || cents <= 0)
              return fail("Enter a positive USD price");
            next = {
              ...b,
              plans: [
                { id: newId, name, cents, cycle },
                ...plans.filter((p) => p.id !== k),
              ],
            };
          } else {
            const email = String(data.get("email")).trim().toLowerCase();
            if (
              !email ||
              customers.some((c) => c.id !== k && c.email === email)
            )
              return fail("Provide a unique email");
            next = {
              ...b,
              customers: [
                { id: newId, name, email },
                ...customers.filter((c) => c.id !== k),
              ],
            };
          }
          if (save(next, "Saved") && !k) {
            e.currentTarget.reset();
            if (isPlan) pick(newId);
            else choose(newId);
          }
        }}
      >
        <div className="fields">
          <label>
            {tr(isPlan ? "Plan name" : "Company")}
            <input
              name="name"
              required
              defaultValue={item?.name ?? product?.name}
            />
          </label>
          {isPlan ? (
            <>
              <label>
                {tr("Price (USD)")} <input
                  name="price"
                  type="number"
                  step=".01"
                  min=".01"
                  disabled={used}
                  required
                  defaultValue={product ? product.cents / 100 : ""}
                />
              </label>
              <label>
                {tr("Cycle")} <select
                  name="cycle"
                  defaultValue={product?.cycle}
                  disabled={used}
                >
                  <option value="Monthly">{tr("Monthly")}</option>
                  <option value="Annual">{tr("Annual")}</option>
                </select>
              </label>
            </>
          ) : (
            <label>
              {tr("Fictional email")} <input
                name="email"
                type="email"
                required
                defaultValue={item?.email}
              />
            </label>
          )}
        </div>
        <div className="bar">
          <button>
            {tr(k ? "Save changes" : isPlan ? "Add plan" : "Add customer")}
          </button>
          {k && !used && (
            <button
              type="button"
              className="light"
              onClick={() => {
                if (confirm(tr("Remove unused record?")))
                  save(
                    { ...b, [list]: b[list].filter((x) => x.id !== k) },
                    "Removed",
                  );
              }}
            >
              {tr("Remove")} </button>
          )}
        </div>
      </form>
    );
  }
  const data: object[] =
    page === "Subscriptions"
      ? contracts
      : page === "Invoices"
        ? bills
        : page === "Webhooks"
          ? hooks
          : page === "Customers"
            ? customers.filter(matches)
            : stats.byPlan.filter(matches);
  return (
    <>
      {panel}
      <Metrics
        items={{
          Active: stats.active,
          MRR: money(stats.mrr),
          ARR: money(stats.arr),
          "Starts · all time": subs.length,
          Canceled: subs.filter((s) => s.canceled).length,
          "Past due": subs.filter((s) => s.status === "Past due").length,
        }}
      />
      <div className="grid">
        <section>
          <h2>{tr("New subscription")}</h2>
          <label>
            {tr("Customer")} <select value={selected} onChange={(e) => choose(e.target.value)}>
              {available.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="fields">
            {planPicker(activePlan, pick, "Plan")}
            <Field
              label="Payment outcome"
              value={outcome}
              set={change}
              options={["Success", "Declined"]}
            />
          </div>
          <button
            disabled={!selected || !activePlan}
            onClick={() => action("start", selected, activePlan)}
          >
            {tr("Start subscription")} </button>
          <p className="hint">
            {tr(available.length
              ? "One live subscription per customer."
              : "Add a customer to start another subscription.")}{" "}
            {tr("Outcome applies to starts and changes. Retry models a successful payment. Changes bill a full term immediately. No proration or automatic renewal.")} </p>
        </section>
        <section>
          <h2>{tr("Revenue by plan")}</h2>
          {stats.byPlan.map((p) => (
            <div key={p.id}>
              <div className="pair">
                <b>
                  {p.name} · {p.count} {tr("active")} </b>
                <span>
                  {money(p.collected)} {tr("paid ·")} {money(p.arr / 12)} MRR
                </span>
              </div>
              <progress max={stats.arr || 1} value={p.arr} />
            </div>
          ))}
          <p className="hint">
            {tr("MRR = active monthly fees + annual fees ÷ 12. ARR = MRR × 12. Paid totals include historical mock payments. Metrics cover all records.")} </p>
        </section>
      </div>
      <section>
        <div className="bar">
          {["Subscriptions", "Customers", "Plans", "Invoices", "Webhooks"].map(
            (x) => (
              <button
                className={page === x ? "" : "light"}
                key={x}
                onClick={() => {
                  tab(x);
                  query("");
                }}
              >
                {tr(x)}
              </button>
            ),
          )}
        </div>
        <div className="fields">
          <Field label="Search records" value={search} set={query} />
          <Exports name={page} rows={data} />
        </div>
        {page === "Subscriptions" &&
          contracts.map((s) => {
            const next =
              plans.find((p) => p.id === choices[s.id] && p.id !== s.plan)
                ?.id ??
              plans.find((p) => p.id !== s.plan)?.id ??
              "";
            return (
              <div key={s.id} className="row">
                <div className="pair">
                  <b>
                    {s.company} · {s.product} · {money(offer(s.plan).cents)} /{" "}
                    {tr(offer(s.plan).cycle)}
                  </b>
                  <b className={s.status === "Active" ? "ok" : "bad"}>
                    {tr(s.status)}
                  </b>
                </div>
                <span>
                  {s.started} · {s.id}
                </span>
                {!s.canceled && (
                  <div className="bar">
                    {s.status === "Past due" ? (
                      <button onClick={() => action("retry", s.id, s.plan)}>
                        {tr("Retry payment")} </button>
                    ) : (
                      next && (
                        <>
                          {planPicker(
                            next,
                            (v) => assign({ ...choices, [s.id]: v }),
                            "Switch to",
                            s.plan,
                          )}
                          <button onClick={() => action("change", s.id, next)}>
                            {tr("Change plan")} </button>
                        </>
                      )
                    )}
                    <button
                      className="light"
                      onClick={() => {
                        if (confirm(tr("Cancel subscription")+" · "+s.company+"?"))
                          action("cancel", s.id, s.plan);
                      }}
                    >
                      {tr("Cancel subscription")} </button>
                  </div>
                )}
              </div>
            );
          })}
        {page === "Invoices" &&
          bills.map((i) => (
            <div key={i.id} className="row">
              <b>
                {i.company} · {i.label.replace(/(Annual|Monthly)$/,tr)} · {money(i.cents)} · {tr(i.status)}
              </b>
              {i.issued} · {i.attempts} {tr("payment attempts ·")} {i.id}
            </div>
          ))}
        {page === "Webhooks" &&
          hooks.map((e, i) => (
            <div className="row" key={i}>
              <b>
                {e.event} · {e.company}
              </b>
              {e.at} · {tr(e.detail)} · {e.sub}
            </div>
          ))}
        {(page === "Customers" || page === "Plans") && (
          <>
            {page === "Plans" && (
              <p>
                {tr("Used plan rates are fixed to preserve billing history. Add a new plan to change pricing.")} </p>
            )}
            {editor(page === "Plans")}
            {(page === "Plans" ? plans : customers).filter(matches).map((x) => (
              <details className="row" key={x.id}>
                <summary>
                  {x.name} ·{" "}
                  {"email" in x ? x.email : money(x.cents) + " " + tr(x.cycle)}
                </summary>
                {editor(page === "Plans", x.id)}
              </details>
            ))}
          </>
        )}
      </section>
    </>
  );
}
