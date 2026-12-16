import { id, now } from "./kit";
export type Plan = { id: string; name: string; cents: number; cycle: string };
export type Customer = { id: string; name: string; email: string };
export type Sub = {
  id: string;
  customer: string;
  plan: string;
  status: string;
  started: string;
  canceled: string;
};
export type Invoice = {
  id: string;
  sub: string;
  customer: string;
  plan: string;
  label: string;
  cents: number;
  issued: string;
  paid: string;
  attempts: number;
  status: string;
};
export type Activity = {
  at: string;
  sub: string;
  event: string;
  detail: string;
};
export type Book = {
  customers: Customer[];
  plans: Plan[];
  subs: Sub[];
  invoices: Invoice[];
  events: Activity[];
};
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100,
  );
export const annual = (p: Plan) => p.cents * (p.cycle === "Annual" ? 1 : 12);
export function summary(book: Book) {
  const active = book.subs.filter((s) => s.status === "Active");
  const byPlan = book.plans.map((p) => {
    const count = active.filter((s) => s.plan === p.id).length;
    const collected = book.invoices
      .filter((i) => i.plan === p.id && i.paid)
      .reduce((n, i) => n + i.cents, 0);
    return { ...p, count, collected, arr: annual(p) * count };
  });
  const arr = byPlan.reduce((sum, p) => sum + p.arr, 0);
  return { byPlan, arr, mrr: arr / 12, active: active.length };
}
export function transact(
  book: Book,
  action: "start" | "change" | "cancel" | "retry",
  target: string,
  plan: string,
  decline = false,
) {
  const b = structuredClone(book),
    at = now();
  const p = b.plans.find((x) => x.id === plan);
  if (action === "start") {
    if (!p || !b.customers.some((c) => c.id === target))
      throw Error("Choose a customer and a plan");
    if (b.subs.some((s) => s.customer === target && !s.canceled))
      throw Error("Customer already has a subscription");
    b.subs.unshift({
      id: id(),
      customer: target,
      plan,
      status: "Pending",
      started: at,
      canceled: "",
    });
  }
  const s =
    action === "start" ? b.subs[0] : b.subs.find((x) => x.id === target);
  if (!s || s.canceled) throw Error("Inactive subscription");
  function record(event: string, detail: string) {
    b.events.unshift({ at, sub: subId, event, detail });
  }
  const subId = s.id;
  const current = b.plans.find((x) => x.id === s.plan)!;
  if (action === "cancel") {
    s.canceled = at;
    s.status = "Canceled";
    for (const i of b.invoices)
      if (i.sub === s.id && i.status === "Open") {
        i.status = "Void";
        record("invoice.voided", i.id);
      }
    record("subscription.deleted", current.name);
    return b;
  }
  if (action === "change") {
    if (!p || p.id === s.plan || s.status !== "Active")
      throw Error("Select a different plan for an active subscription");
    const direction =
      annual(p) > annual(current)
        ? "Upgrade"
        : annual(p) < annual(current)
          ? "Downgrade"
          : "Change";
    record(
      "subscription.updated",
      direction + " · " + current.name + " → " + p.name,
    );
    s.plan = p.id;
  }
  if (action === "start") record("subscription.created", current.name);
  if (action !== "retry" && p) {
    const invoice = {
      id: id(),
      sub: s.id,
      customer: s.customer,
      plan: p.id,
      label: p.name + " · " + p.cycle,
      cents: p.cents,
      issued: at,
      paid: "",
      attempts: 0,
      status: "Open",
    };
    b.invoices.unshift(invoice);
    record("invoice.created", invoice.id);
  }
  const invoice = b.invoices.find((i) => i.sub === s.id && i.status === "Open");
  if (!invoice) throw Error("No outstanding invoice");
  invoice.attempts++;
  if (decline) {
    s.status = "Past due";
    record("invoice.payment_failed", invoice.id);
  } else {
    invoice.status = "Paid";
    invoice.paid = at;
    s.status = "Active";
    record("invoice.paid", invoice.id);
  }
  return b;
}
export function seed() {
  let b: Book = {
    customers: [
      "Orchard Works",
      "Cascade Studio",
      "Foxglove",
      "Alpine Lab",
      "Beacon Tools",
    ].map((name, i) => ({
      name,
      id: id(),
      email: "team" + i + "@example.invalid",
    })),
    plans: ["Starter", "Team", "Scale"].map((name, i) => ({
      id: id(),
      name,
      cycle: i === 2 ? "Annual" : "Monthly",
      cents: [4900, 12900, 252000][i],
    })),
    subs: [],
    invoices: [],
    events: [],
  };
  for (let n = 0; n < 4; n++)
    b = transact(b, "start", b.customers[n].id, b.plans[n % 3].id, n === 3);
  return b;
}
