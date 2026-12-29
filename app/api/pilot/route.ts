import { getActor } from "../../../lib/authz";
import { prisma } from "../../../lib/prisma";
import {
  entry,
  report,
  weeklyEstimate, groupTerms,
  planReports,
  keywordSources,
  rule,
  trigger,
  check,
} from "../../../lib/pilot.mjs";

async function infer(input: object) {
  if (process.env.PILOT_LOCAL !== "1") throw new Error("disabled");
  const r = await fetch("http://127.0.0.1:8015/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(55000),
  });
  if (!r.ok) throw new Error("Inference unavailable");
  return r.json();
}
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(req: Request) {
  try {
    if (
      req.headers.get("x-pilot") !== "1" ||
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      return json({ error: "Invalid request" }, 403);
    if (Number(req.headers.get("content-length")) > 6000000)
      return json({ error: "File too large" }, 413);
    const b = await req.json();
    const { op } = b;
    if (["image", "voice", "invoice"].includes(op)) {
      check(typeof b.raw === "string" && b.raw.length <= 5600000);
      if (op !== "invoice") {
        if (process.env.PILOT_MEDIA !== "1")
          return json({ error: "Store media search is disabled" }, 403);
        return json(await infer({ op, raw: b.raw }));
      }
    }
    const cron =
      op === "tick" &&
      process.env.PILOT_CRON_KEY &&
      req.headers.get("authorization") ===
        "Bearer " + process.env.PILOT_CRON_KEY;
    const actor = cron ? null : await getActor(req);
    const merchantId = cron ? b.store : actor?.merchantId;
    if (
      !merchantId ||
      typeof merchantId !== "string" ||
      (!cron && actor?.role !== "owner") ||
      !(await prisma.merchant.findFirst({
        where: { id: merchantId, status: "active" },
      }))
    )
      return json({ error: "Active store owner required" }, 403);
    const author = actor?.email || "scheduler";
    if (op === "invoice") {
      if (process.env.PILOT_LOCAL !== "1") return json({error:"OCR is offline. Enter invoice details manually."}, 503);
      return json(await infer({ op, raw: b.raw }));
    }
    if (op === "save") {
      const e = entry(b);
      await prisma.$transaction(async (tx) => {
        await tx.retailEntry.create({
          data: {
            merchantId,
            author,
            key: e.key,
            kind: e.kind,
            payload: JSON.stringify(e.data),
          },
        });
        if ("lines" in e.data)
          for (const line of e.data.lines) {
            const result = await tx.product.updateMany({
              where: { id: line.id, merchantId, active: true },
              data: { inventory: { increment: line.units } },
            });
            check(result.count === 1);
          }
      });
      return json({ saved: true });
    }
    const q = String(b.q || "")
      .trim()
      .slice(0, 500);
    if (op === "remove") {
      check(typeof b.key === "string");
      await prisma.retailEntry.deleteMany({
        where: { merchantId, key: b.key, kind: "rule" },
      });
      return json({ removed: true });
    }
    if (op === "preview" || op === "enable") {
      const data = rule(q);
      if (op === "enable")
        await prisma.retailEntry.create({
          data: {
            merchantId,
            author,
            key: "rule:" + JSON.stringify(data),
            kind: "rule",
            payload: JSON.stringify(data),
          },
        });
      return json(data);
    }
    const since = (days: number) => new Date(Date.now() - days * 86400000);
    const [products, orders, sessions, entries] = await Promise.all([
      prisma.product.findMany({
        where: { merchantId, active: true },
        select: { id: true, name: true, inventory: true },
      }),
      prisma.checkoutEvent.findMany({
        where: { merchantId, createdAt: { gte: since(56) } },
        select: {
          createdAt: true,
          productId: true,
          amountPaise: true,
          status: true,
        },
      }),
      prisma.shoppingSession.findMany({
        where: {
          merchantId,
          matchQuality: { in: ["none", "weak"] },
          createdAt: { gte: since(30) },
        },
        orderBy: { createdAt: "desc" },
        select: {
          query: true,
          createdAt: true,
          intentJson: true,
          matchQuality: true,
        },
      }),
      prisma.retailEntry.findMany({
        where: { merchantId },
        orderBy: { createdAt: "asc" },
      }),
    ]);
    const view = report(products, orders, sessions, entries);
    const stock = view.stock.map(({ id, name, inventory, units, reorder }) => ({
      id,
      name,
      inventory,
      units,
      reorder,
    }));
    if (op === "tick") {
      for (const r of view.rules) {
        const result = trigger(r, view);
        if (!result) continue;
        const date = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
        const key = "alert:" + date + r.key;
        await prisma.retailEntry.upsert({
          where: { merchantId_key: { merchantId, key } },
          create: {
            merchantId,
            author,
            key,
            kind: "alert",
            payload: JSON.stringify({ date, type: r.type, result }),
          },
          update: {},
        });
      }
      return json({ checked: view.rules.length });
    }
    if (op === "forecast") {
      const rows = view.stock.slice(0, 100);
      const predictions = await infer({
        op,
        series: rows.map((p) => p.history),
      }).catch(() => rows.map((p) => weeklyEstimate(p.history)));
      return json(
        rows.map((p, i) => ({
          ...stock[i],
          ...predictions[i],
          buy7: Math.max(0, Math.ceil(predictions[i].week) - p.inventory),
        })),
      );
    }
    if (op === "cluster") {
      const texts = sessions
        .slice(0, 200)
        .map((s) => s.query)
        .filter((s) => s.trim());
      if (!texts.length) return json([]);
      const { model, labels } = await infer({ op, texts }).catch(() => groupTerms(texts));
      const groups = new Map<number, { example: string; count: number }>();
      texts.forEach((t, i) => {
        const g = groups.get(labels[i]) || { example: t, count: 0 };
        g.count++;
        groups.set(labels[i], g);
      });
      return json({
        model,
        groups: [...groups.values()].sort((a, b) => b.count - a.count),
      });
    }
    const { sales, demand, ledger, documents, rules, alerts } = view;
    const tools = {
      sales,
      demand,
      stock,
      ledger,
      documents: documents.map(({ party, number, total, date, lines }) => ({
        party,
        number,
        total,
        date,
        lines,
      })),
    };
    if (op === "draft") {
      const items = stock.filter((p) => p.reorder > 0);
      check(items.length);
      await prisma.retailEntry.create({
        data: {
          merchantId,
          author,
          key: crypto.randomUUID(),
          kind: "draft",
          payload: JSON.stringify({
            type: "Purchase draft",
            date: new Date(),
            items,
          }),
        },
      });
      return json(items);
    }
    if (op === "ask") {
      check(q.length > 0);
      const started = Date.now();
      const proposal = await infer({ op: "plan", q }).catch(() => null);
      const plan = planReports(q, proposal?.tools);
      if (!plan.length)
        return json({
          message:
            "Try sales, demand, inventory, payments or an invoice reference.",
        });
      const results: Record<string, unknown> = {};
      for (const name of plan) {
        if (name !== "documents") {
          results[name] = tools[name as keyof typeof tools];
          continue;
        }
        const docs = documents.slice(-100);
        const search = docs.length
          ? await infer({
              op: "retrieve",
              q,
              docs: docs.map(({ party, number, text }) => ({
                party,
                number,
                text,
              })),
            }).catch(() => null)
          : null;
        const matches: { index: number; offset: number; excerpt: string }[] =
          Array.isArray(search?.sources)
            ? search.sources
            : keywordSources(q, docs);
        const sources = matches
          .slice(0, 5)
          .flatMap(({ index, offset, excerpt }) => {
            const d = docs[index];
            if (
              !d ||
              !Number.isInteger(offset) ||
              offset < 0 ||
              typeof excerpt !== "string" ||
              !excerpt ||
              d.text.slice(offset, offset + excerpt.length) !== excerpt
            )
              return [];
            return [
              {
                supplier: d.party,
                invoice: d.number,
                date: d.date,
                total: d.total,
                offset,
                excerpt,
              },
            ];
          });
        results.documents = {
          method: search?.model ? "BM25 + " + search.model : "keywords",
          passages: search?.chunks ?? docs.length,
          sources: sources.length
            ? sources
            : "No match. Try the supplier or invoice number.",
        };
      }
      return json({
        planner: Array.isArray(proposal?.tools) ? "Ollama + rules" : "rules",
        reports: plan.join(", "),
        elapsedMs: Date.now() - started,
        results,
      });
    }
    check(op === "view");
    return json({ ...tools, rules, alerts });
  } catch (e) {
    if (
      e instanceof RangeError ||
      e instanceof SyntaxError ||
      e instanceof TypeError
    )
      return json(
        { error: "Check fields, product IDs and invoice total." },
        400,
      );
    if ((e as { code?: string })?.code === "P2002")
      return json({ error: "Already recorded. Refresh before retrying." }, 409);
    return json(
      { error: "Operation failed. Check migrations and the local AI service." },
      503,
    );
  }
}
