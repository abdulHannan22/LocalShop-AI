import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import * as core from "../lib/pilot.mjs";

// Exercise the real handler with in-memory boundaries, without a live merchant DB.
const source = readFileSync(
  new URL("../app/api/pilot/route.ts", import.meta.url),
  "utf8",
);
const js = stripTypeScriptTypes(
  source
    .slice(source.indexOf("async function infer"))
    .replace("export async function POST", "async function POST"),
);
function client(actor, db = {}) {
  const handler = Function(
    "getActor",
    "prisma",
    ...Object.keys(core),
    js + "\nreturn POST",
  )(async () => actor, db, ...Object.values(core));
  return (body) =>
    handler(
      new Request("http://localhost/api/pilot", {
        method: "POST",
        headers: { "x-pilot": "1", "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
}
const owner = {
  merchantId: "store1",
  role: "owner",
  email: "owner@example.com",
};
const merchant = { findFirst: async () => owner };
test("no account and non-owner denied", async () => {
  for (const actor of [null, { ...owner, role: "viewer" }])
    assert.equal((await client(actor)({ op: "view" })).status, 403);
});
test("store ID comes from actor for all reads", async () => {
  const stores = [];
  const table = {
    findMany: async ({ where }) => {
      stores.push(where.merchantId);
      return [];
    },
  };
  const res = await client(owner, {
    merchant,
    product: table,
    checkoutEvent: table,
    shoppingSession: table,
    retailEntry: table,
  })({ op: "view", store: "other" });
  assert.equal(res.status, 200);
  assert.deepEqual(stores, Array(4).fill("store1"));
});
test("invoice with unavailable product fails within transaction", async () => {
  let filter;
  const db = {
    merchant,
    $transaction: (fn) =>
      fn({
        retailEntry: { create: async () => {} },
        product: {
          updateMany: async ({ where }) => {
            filter = where;
            return { count: 0 };
          },
        },
      }),
  };
  const res = await client(
    owner,
    db,
  )({
    op: "save",
    kind: "invoice",
    number: "A",
    party: "p",
    total: 200,
    lines: [{ id: 4, units: 2, cost: 100 }],
  });
  assert.equal(res.status, 400);
  assert.deepEqual(filter, { id: 4, merchantId: "store1", active: true });
});
