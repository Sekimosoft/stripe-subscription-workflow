import { it, expect } from "vitest";
import { seed, summary, transact } from "./engine";
it("normalizes annual contracts and excludes unpaid invoices", () => {
  const b = seed();
  expect(summary(b).mrr).toBe(38800);
  const s = b.subs[0];
  const next = transact(b, "retry", s.id, s.plan);
  expect(summary(next).arr).toBe(43700 * 12);
  expect(next.invoices.length).toBe(4);
  expect(() => transact(next, "retry", s.id, s.plan)).toThrow();
});
it("tracks upgrades, cancellations and paid amounts separately", () => {
  const b = seed();
  const s = b.subs[3];
  const changed = transact(b, "change", s.id, b.plans[2].id);
  expect(summary(changed).mrr).toBe(54900);
  const end = transact(changed, "cancel", s.id, s.plan);
  expect(summary(end).mrr).toBe(33900);
  expect(summary(end).byPlan[2].collected).toBe(504000);
  expect(end.events[0].event).toBe("subscription.deleted");
});
