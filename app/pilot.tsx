"use client";
import { useState } from "react";
import { call, upload } from "./pilot-client";
import type { report } from "../lib/pilot.mjs";
type View = ReturnType<typeof report>;
const money = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    value / 100,
  );
const paise = (amount: string) => Math.round(Number(amount) * 100);
const blank = { id: 0, units: 1, cost: "" };
function Data({ value }: { value: unknown }) {
  if (value === null || typeof value !== "object")
    return <>{String(value ?? "—")}</>;
  const rows = Array.isArray(value) ? value : [value];
  if (!rows.length) return <small>No records yet</small>;
  if (!rows[0] || typeof rows[0] !== "object") return <>{rows.join(" · ")}</>;
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  return (
    <div style={{ overflow: "auto", maxHeight: 350 }}>
      <table style={{ width: "100%", textAlign: "left" }}>
        <thead>
          <tr>
            {keys.map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {keys.map((k) => (
                <td
                  key={k}
                  style={{
                    padding: 8,
                    verticalAlign: "top",
                    maxWidth: 480,
                    overflowWrap: "anywhere",
                  }}
                >
                  {typeof r[k] === "number" &&
                  /^(total|cost|balance|checkoutPaise|lastSevenDays|opening|cash|online|closing|sale)$/.test(
                    k,
                  ) ? (
                    money(r[k])
                  ) : (
                    <Data value={r[k]} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default function Pilot() {
  const [v, set] = useState<View>(),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [q, ask] = useState("What needs restocking?"),
    [result, show] = useState<unknown>();
  const [party, who] = useState(""),
    [amount, pay] = useState(""),
    [kind, choose] = useState("sale");
  const [number, ref] = useState(""),
    [text, note] = useState(""),
    [lines, edit] = useState([blank]);
  const [rule, change] = useState("Alert when stock falls below 10"),
    [preview, plan] = useState<unknown>();
  const [key, renew] = useState("");
  async function run(fn: () => Promise<void>) {
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(String(e));
    } finally {
      wait(false);
    }
  }
  const reload = async () => {
    set(await call("view"));
    if (!key) renew(crypto.randomUUID());
  };
  const invoke = (op: string) =>
    run(async () => {
      show(await call(op, { q }));
      if (op === "draft") await reload();
    });
  const save = () =>
    run(async () => {
      if (
        !window.confirm(
          kind === "invoice"
            ? "Receive all listed stock and record supplier payable?"
            : "Post this ledger entry?",
        )
      )
        return;
      await call("save", {
        key,
        kind,
        party,
        total: paise(amount),
        number,
        text,
        lines: lines.map((l) => ({ ...l, cost: paise(l.cost) })),
      });
      who("");
      pay("");
      ref("");
      note("");
      edit([blank]);
      renew(crypto.randomUUID());
      show(undefined);
      await reload();
    });
  return (
    <section className="admin-view">
      <div className="view-toolbar">
        <div>
          <h2>BizPilot</h2>
          <p>Retail operations · Owner workspace</p>
        </div>
        <button
          className="secondary-action"
          disabled={busy}
          onClick={() => run(reload)}
        >
          {busy ? "Working…" : v ? "Refresh" : "Open workspace"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {v && (
        <fieldset className="pilot" disabled={busy}>
          <style>
            {
              ".pilot{min-width:0;border:0;padding:0}.pilot details{padding:16px 0;border-bottom:1px solid #89949866}.pilot summary{cursor:pointer;font-weight:650}.pilot :is(input,select,textarea,button){padding:9px;margin:5px 4px 5px 0;border:1px solid #879997;border-radius:8px;max-width:100%}.pilot button{background:#164d40;color:white;cursor:pointer}.pilot table{font-size:14px}.pilot th{padding:8px;background:#839a9620}.pilot textarea{width:100%}"
            }
          </style>
          <div className="metric-grid">
            <article>
              <span>Paid checkouts · 30 days</span>
              <strong>{money(v.sales.checkoutPaise)}</strong>
            </article>
            <article>
              <span>Manual receivables · closing</span>
              <strong>{money(v.sales.closing)}</strong>
            </article>
            <article>
              <span>Weak or missed searches</span>
              <strong>{v.demand.reduce((s, d) => s + d.count, 0)}</strong>
            </article>
          </div>
          <input
            style={{ width: "65%" }}
            aria-label="Question"
            value={q}
            onChange={(e) => ask(e.target.value)}
          />
          <button onClick={() => invoke("ask")}>Ask BizPilot</button>
          <p>
            Ask for multiple reports, e.g. “Show sales, stock and missed
            demand”. Search invoices by supplier or reference. Reports use fixed
            windows.
          </p>
          <button onClick={() => invoke("cluster")}>
            Group similar queries
          </button>
          <button onClick={() => invoke("forecast")}>Forecast 7 days</button>
          <button onClick={() => invoke("draft")}>
            Save 30-day purchase draft
          </button>
          {result !== undefined && <Data value={result} />}
          <details>
            <summary>Demand and stock · 30 days</summary>
            <Data value={v.demand} />
            <Data
              value={v.stock.map(({ id, name, inventory, units, reorder }) => ({
                id,
                name,
                inventory,
                units,
                reorder,
              }))}
            />
          </details>
          <details>
            <summary>Daily closing and reminders</summary>
            <p>
              Manual ledger only · IST · positive supplier balances are payable
            </p>
            <Data value={v.sales.daily} />
            <Data value={v.ledger} />
            {v.ledger
              .filter((r) => !r.vendor && r.balance > 0)
              .map((r) => (
                <p key={r.party}>
                  Hello {r.party}, our records show an outstanding balance of{" "}
                  {money(r.balance)}. Please confirm your expected payment date.
                  Thank you.
                </p>
              ))}
          </details>
          <details>
            <summary>Record sale, payment or supplier invoice</summary>
            <select
              aria-label="Entry type"
              value={kind}
              onChange={(e) => {
                choose(e.target.value);
                who("");
                pay("");
              }}
            >
              {["sale", "cash", "online", "supplier", "invoice"].map((k, i) => (
                <option key={k} value={k}>
                  {
                    [
                      "Credit sale",
                      "Cash received",
                      "Online received",
                      "Supplier payment",
                      "Receive invoice",
                    ][i]
                  }
                </option>
              ))}
            </select>
            {kind === "invoice" && (
              <>
                <p>
                  Optional PDF or photo · check all values against the original
                </p>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f)
                      run(async () => {
                        const { text, draft } = await upload("invoice", f);
                        note(text);
                        who(String(draft?.party || ""));
                        ref(String(draft?.number || ""));
                        pay(String((draft?.total || 0) / 100));
                        edit(
                          Array.isArray(draft?.items) && draft.items.length
                            ? draft.items
                                .slice(0, 100)
                                .map(
                                  (item: {
                                    name: string;
                                    units: number;
                                    cost: number;
                                  }) => ({
                                    id:
                                      v.stock.find(
                                        (p) =>
                                          p.name.toLowerCase() ===
                                          String(item.name).toLowerCase(),
                                      )?.id || 0,
                                    units: Number(item.units),
                                    cost: String(item.cost / 100),
                                  }),
                                )
                            : [blank],
                        );
                      });
                  }}
                />
                <textarea
                  placeholder="Invoice source text"
                  value={text}
                  onChange={(e) => note(e.target.value)}
                />
                <input
                  placeholder="Invoice number"
                  value={number}
                  onChange={(e) => ref(e.target.value)}
                />
                {lines.map((l, i) => (
                  <div key={i}>
                    <select
                      aria-label="Product"
                      value={l.id}
                      onChange={(e) =>
                        edit(
                          lines.map((x) =>
                            x === l ? { ...x, id: +e.target.value } : x,
                          ),
                        )
                      }
                    >
                      <option value={0}>Select product</option>
                      {v.stock.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    Units{" "}
                    <input
                      type="number"
                      min="1"
                      value={l.units}
                      onChange={(e) =>
                        edit(
                          lines.map((x) =>
                            x === l ? { ...x, units: +e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <input
                      placeholder="Unit cost ₹"
                      value={l.cost}
                      onChange={(e) =>
                        edit(
                          lines.map((x) =>
                            x === l ? { ...x, cost: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <button onClick={() => edit(lines.filter((x) => x !== l))}>
                      Remove
                    </button>
                  </div>
                ))}
                <button onClick={() => edit([...lines, { ...blank }])}>
                  Add item
                </button>{" "}
                {money(lines.reduce((s, l) => s + l.units * paise(l.cost), 0))}
              </>
            )}
            <div>
              <input
                placeholder="Customer or supplier"
                value={party}
                onChange={(e) => who(e.target.value)}
              />
              <input
                placeholder="Total ₹"
                value={amount}
                onChange={(e) => pay(e.target.value)}
              />
              <button onClick={save}>Review and post</button>
            </div>
          </details>
          <details>
            <summary>Automation and purchase drafts</summary>
            <p>
              Stock below N, demand at least N, or weekly Sunday report at 8 PM
              IST. Requires scheduler.
            </p>
            <input
              style={{ width: "55%" }}
              value={rule}
              onChange={(e) => {
                change(e.target.value);
                plan(undefined);
              }}
            />
            <button
              onClick={() =>
                run(async () => plan(await call("preview", { q: rule })))
              }
            >
              Preview
            </button>
            {preview !== undefined && (
              <>
                <Data value={preview} />
                <button
                  onClick={() =>
                    run(async () => {
                      await call("enable", { q: rule });
                      plan(undefined);
                      await reload();
                    })
                  }
                >
                  Enable rule
                </button>
              </>
            )}
            {v.rules.map((r) => (
              <p key={r.key}>
                {r.type} · {r.threshold}{" "}
                <button
                  onClick={() =>
                    run(async () => {
                      await call("remove", { key: r.key });
                      await reload();
                    })
                  }
                >
                  Disable
                </button>
              </p>
            ))}
            {v.alerts.map((a, i) => (
              <Data key={i} value={a} />
            ))}
          </details>
        </fieldset>
      )}
    </section>
  );
}
