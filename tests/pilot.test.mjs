import test from "node:test";
import assert from "node:assert/strict";
import { entry, report, rule, trigger, route } from "../lib/pilot.mjs";
const bill = {
  kind: "invoice",
  party: " Acme ",
  number: "B2",
  lines: [{ id: 1, units: 2, cost: 500 }],
  total: 1000,
};
test("invoice retries normalize supplier and invoice id", () =>
  assert.equal(
    entry(bill).key,
    entry({ ...bill, party: "acme", number: "b2" }).key,
  ));
test("invalid or unbalanced receipts fail", () => {
  for (const change of [
    { total: 500 },
    { total: -1 },
    { lines: [] },
    { lines: [{ id: 1, units: 0.5, cost: 2000 }] },
  ])
    assert.throws(() => entry({ ...bill, ...change }));
});
test("IST opening, receipts and payables are separate", () => {
  const now = Date.parse("2026-12-28T18:31Z");
  const rows = ["sale", "sale", "online", "cash", "invoice", "supplier"].map(
    (kind, i) => ({
      kind,
      createdAt: now - (i ? 0 : 120000),
      payload: JSON.stringify({
        party: "a",
        total: [200, 300, 20, 30, 100, 40][i],
      }),
    }),
  );
  const v = report([], [], [], rows, now);
  assert.equal(v.sales.daily.opening, 200);
  assert.equal(v.sales.closing, 450);
  assert.deepEqual(
    v.ledger.map((a) => a.balance),
    [450, 60],
  );
});
test("ignore unpaid checkouts and strong matches", () => {
  const v = report(
    [{ id: 1, name: "Curtain", inventory: 0 }],
    ["paid", "created", "delivered", "cancelled"].map((status) => ({
      status,
      productId: 1,
      amountPaise: 100,
      createdAt: Date.now(),
    })),
    ["none", "strong"].map((matchQuality) => ({
      matchQuality,
      createdAt: Date.now(),
      intentJson: "{}",
    })),
    [],
  );
  assert.equal(v.sales.checkoutPaise, 200);
  assert.equal(v.stock[0].reorder, 2);
  assert.equal(v.demand.length, 1);
  assert.equal(trigger(rule("stock below 8"), v)[0].order, 8);
  assert.equal(trigger(rule("demand 2"), v), null);
});
test("Sunday 20:00 IST", () => {
  const r = rule("weekly report");
  assert.equal(
    trigger(r, { sales: { lastSevenDays: 1 } }, new Date("2027-01-03T14:29Z")),
    null,
  );
  assert.deepEqual(
    trigger(r, { sales: { lastSevenDays: 1 } }, new Date("2027-01-03T14:30Z"))
      .checkoutPaise,
    1,
  );
});
test("offline intent fixtures", () => {
  for (const [q, t] of [
    ["stock kitna hai", "stock"],
    ["baki payment", "ledger"],
    ["supplier invoice", "documents"],
    ["sales", "sales"],
    ["unmatched searches", "demand"],
  ])
    assert.equal(route(q), t);
});

test("hosted fallback adapts to growing weekly demand", async () => {
  const { weeklyEstimate, groupTerms } = await import("../lib/pilot.mjs");
  const series = Array.from({ length: 56 }, (_,i)=> Math.floor(i/7)+1);
  assert.deepEqual(weeklyEstimate(series),{model:"last week",week:56,validationMAE:7});
  assert.equal(weeklyEstimate(Array(56).fill(0)).week,0);
  assert.deepEqual(groupTerms(["Blue rug","rug BLUE","red rug"]).labels,[0,0,2]);
});
