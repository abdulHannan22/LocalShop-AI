export function check(ok) {
  if (!ok) throw new RangeError("Invalid retail input");
}
function label(value, n = 120) {
  check(typeof value === "string" && value.trim() && value.length <= n);
  return value.trim();
}
function amount(x) {
  check(Number.isSafeInteger(x) && x > 0 && x <= 1e11);
  return x;
}
export function entry(input) {
  const { kind } = input;
  const party = label(input.party).toLowerCase();
  if (kind === "invoice") {
    const number = label(input.number, 64).toLowerCase();
    check(
      Array.isArray(input.lines) &&
        input.lines.length > 0 &&
        input.lines.length <= 100,
    );
    const lines = input.lines.map((l) => {
      check(l.units <= 100000);
      return { id: amount(l.id), units: amount(l.units), cost: amount(l.cost) };
    });
    check(
      lines.reduce((s, l) => s + l.units * l.cost, 0) === amount(input.total),
    );
    return {
      kind,
      key: JSON.stringify([party, number]),
      data: {
        party,
        number,
        lines,
        total: input.total,
        text: label(input.text || number, 24000),
      },
    };
  }
  check(
    ["sale", "cash", "online", "supplier"].includes(kind) &&
      /^[a-f0-9-]{36}$/.test(input.key),
  );
  return { kind, key: input.key, data: { party, total: amount(input.total) } };
}
export function rule(text) {
  const q = label(text, 300).toLowerCase();
  const threshold = Number(q.match(/\d+/)?.[0] || 10);
  check(threshold > 0 && threshold <= 100000);
  if (/sunday|weekly/.test(q)) return { type: "weekly", threshold: 1 };
  if (/stock|inventory/.test(q)) return { type: "stock", threshold };
  if (/search|demand/.test(q)) return { type: "demand", threshold };
  throw new RangeError();
}
export function route(q) {
  if (/supplier|invoice|quotation/i.test(q)) return "documents";
  if (/payment|ledger|outstanding|udhar|remind|baki/i.test(q)) return "ledger";
  if (/demand|search|unmatched/i.test(q)) return "demand";
  if (/stock|purchase|kharid|inventory|reorder/i.test(q)) return "stock";
  return "sales";
}
const day = 86400000;
/** @param {{id:number,name:string,inventory:number}[]} products */
export function report(products, orders, sessions, entries, now = Date.now()) {
  const sales = new Map(),
    groups = new Map(),
    accounts = new Map();
  let revenue = 0,
    lastSevenDays = 0;
  for (const o of orders) {
    if (!["paid", "packed", "shipped", "delivered"].includes(o.status))
      continue;
    const age = Math.floor((now - Number(o.createdAt)) / day);
    if (age < 0 || age >= 56) continue;
    if (!sales.has(o.productId)) sales.set(o.productId, Array(56).fill(0));
    sales.get(o.productId)[55 - age]++;
    if (age < 30) revenue += o.amountPaise;
    if (age < 7) lastSevenDays += o.amountPaise;
  }
  const stock = products.map((p) => {
    const history = sales.get(p.id) || Array(56).fill(0);
    const units = history.slice(-30).reduce((a, b) => a + b, 0);
    return {
      id: p.id,
      name: p.name,
      inventory: p.inventory,
      units,
      reorder: Math.max(0, units - p.inventory),
      history,
    };
  });
  for (const s of sessions) {
    if (
      !["none", "weak"].includes(s.matchQuality) ||
      now - Number(s.createdAt) > 30 * day
    )
      continue;
    let i = {};
    try {
      i = JSON.parse(s.intentJson) || {};
    } catch {}
    const topic = String(i.category || "general").toLowerCase();
    const key = topic + " • " + s.matchQuality;
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  const documents = [],
    rules = [],
    alerts = [];
  const daily = { opening: 0, sale: 0, cash: 0, online: 0 };
  const date = (t) => new Date(Number(t) + 19800000).toISOString().slice(0, 10);
  for (const e of entries) {
    const data = JSON.parse(e.payload);
    if (e.kind === "rule") {
      rules.push({ ...data, key: e.key });
      continue;
    }
    if (e.kind === "alert" || e.kind === "draft") {
      alerts.push(data);
      continue;
    }
    const vendor = ["supplier", "invoice"].includes(e.kind);
    const key = JSON.stringify([vendor, data.party]);
    const row = accounts.get(key) || {
      party: data.party,
      vendor,
      balance: 0,
      since: null,
    };
    const delta = ["sale", "invoice"].includes(e.kind)
      ? data.total
      : -data.total;
    if (!vendor) {
      if (date(e.createdAt) === date(now)) daily[e.kind] += data.total;
      else daily.opening += delta;
    }
    if (row.balance <= 0 && row.balance + delta > 0)
      row.since = date(e.createdAt);
    row.balance += delta;
    accounts.set(key, row);
    if (e.kind === "invoice")
      documents.push({ ...data, date: date(e.createdAt) });
  }
  return {
    sales: {
      checkoutPaise: revenue,
      lastSevenDays,
      top: stock
        .filter((p) => p.units)
        .sort((a, b) => b.units - a.units)
        .slice(0, 5)
        .map((p) => [p.name, p.units]),
      daily,
      closing: daily.opening + daily.sale - daily.cash - daily.online,
    },
    stock,
    demand: Array.from(groups, ([topic, count]) => ({ topic, count })).sort(
      (a, b) => b.count - a.count,
    ),
    ledger: Array.from(accounts.values()),
    documents,
    rules,
    alerts: alerts.slice(-15).reverse(),
  };
}
export function trigger(r, view, now = new Date()) {
  if (r.type === "weekly") {
    const india = new Date(+now + 19800000);
    return india.getUTCDay() === 0 && india.getUTCHours() >= 20
      ? { checkoutPaise: view.sales.lastSevenDays }
      : null;
  }
  const rows =
    r.type === "stock"
      ? view.stock
          .filter((p) => p.inventory < r.threshold)
          .map((p) => ({
            name: p.name,
            order: Math.max(p.reorder, r.threshold - p.inventory),
          }))
      : view.demand.filter((d) => d.count >= r.threshold);
  return rows.length ? rows : null;
}

// The model can select reports only. It cannot supply tenant IDs or write operations.
export function planReports(q, proposed) {
  const patterns = {
    sales: /\b(sales?|revenue|turnover|bikri|business)\b/i,
    stock: /stock|inventory|reorder|kharid/i,
    demand: /demand|searches|unmatched|missed/i,
    ledger: /ledger|outstanding|payment|reminder|udhar|baki/i,
    documents: /invoice|supplier|quotation|\bbills?\b/i,
  };
  const explicit = Object.entries(patterns)
    .filter(([, regex]) => regex.test(q))
    .map(([k]) => k);
  const valid =
    Array.isArray(proposed) &&
    proposed.every(
      (k) =>
        typeof k === "string" &&
        Object.prototype.hasOwnProperty.call(patterns, k),
    );
  return [...new Set([...explicit, ...(valid ? proposed : [])])];
}

export function keywordSources(q, docs) {
  const words =
    q
      .toLowerCase()
      .match(/[\p{L}\p{N}-]+/gu)
      ?.filter(
        (w) =>
          !["find", "invoice", "supplier", "show", "for", "the", "me"].includes(
            w,
          ),
      ) || [];
  return docs
    .map((d, index) => {
      const content = [d.party, d.number, d.text].join(" ").toLowerCase();
      const hits = words.filter((w) => content.includes(w));
      const offset = Math.max(
        0,
        d.text.toLowerCase().indexOf(hits[0] || "") - 80,
      );
      return {
        index,
        offset,
        excerpt: d.text.slice(offset, offset + 768),
        hits: hits.length,
      };
    })
    .filter((r) => r.hits)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 5);
}

// CPU-only hosting path. Select a weekly estimator on four rolling holdouts.
export function weeklyEstimate(series) {
  const methods = [
    ["28-day mean", 28], ["14-day mean", 14], ["last week", 7]
  ];
  const estimate = (end, days) =>
    series.slice(end-days,end).reduce((sum,x)=>sum+x,0)*7/days;
  const results = methods.map(([model,days])=>{
    const errors = [28,35,42,49].map(end=>
      Math.abs(estimate(end,days)-estimate(end+7,7)));
    return {model,week:estimate(56,days),validationMAE:errors.reduce((a,b)=>a+b,0)/4};
  });
  return results.sort((a,b)=>a.validationMAE-b.validationMAE)[0];
}

export function groupTerms(texts) {
  const groups = new Map();
  const labels = texts.map((text,i)=>{
    const terms = new Set(text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []);
    const key = [...terms].sort().join(" ") || text;
    if (!groups.has(key)) groups.set(key,i);
    return groups.get(key);
  });
  return {model:"normalized word sets",labels};
}
