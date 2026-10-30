import { countTodayGeminiCalls, listCheckouts, listRecentAudit } from "../../../lib/audit-store";
import { listProducts } from "../../../lib/product-store";
import { can, getActor } from "../../../lib/authz";
import { getRuntimeValue } from "../../../lib/runtime-env";
import { prisma } from "../../../lib/prisma";

export async function GET(request: Request) {
  const actor = await getActor(request);
  if (!actor?.merchantId || !can(actor, "insights:read")) return Response.json({ error: "Insights permission is required." }, { status: actor ? 403 : 401 });
  const [products, orders, audit, geminiCallsToday, sessions] = await Promise.all([
    listProducts(actor.merchantId),
    listCheckouts(100, actor.merchantId),
    listRecentAudit(200, actor.merchantId),
    countTodayGeminiCalls(actor.merchantId),
    prisma.shoppingSession.findMany({
      where: { merchantId: actor.merchantId },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { query: true, matchQuality: true, intentJson: true, createdAt: true },
    }),
  ]);
  const geminiDailyLimit = Number(getRuntimeValue("GEMINI_DAILY_LIMIT") ?? "200");

  type OrderRow = (typeof orders)[number];
  type AuditRow = (typeof audit)[number];

  const inventoryUnits = products.reduce((sum: number, p) => sum + p.inventory, 0);
  const revenuePaise = orders
    .filter((o: OrderRow) => o.status !== "cancelled")
    .reduce((sum: number, o: OrderRow) => sum + o.amountPaise, 0);
  const distinctOrderKeys = new Set(orders.map((order) => order.providerReference ?? order.checkoutId));
  const paidOrders = orders.filter((order) => ["paid", "packed", "shipped", "delivered"].includes(order.status));
  const cancelledOrders = orders.filter((order) => order.status === "cancelled");

  const hits = audit.filter((e: AuditRow) => e.eventType === "recommendation.hit").length;
  const misses = audit.filter((e: AuditRow) => e.eventType === "recommendation.miss").length;
  const recommendationOutcomes = hits + misses;
  const demandMap = new Map<string, { requests: number; misses: number }>();
  for (const session of sessions) {
    let category = "other";
    try {
      const intent = JSON.parse(session.intentJson) as { category?: unknown };
      if (typeof intent.category === "string" && intent.category.trim()) category = intent.category.trim().toLowerCase();
    } catch {
      category = "other";
    }
    const current = demandMap.get(category) ?? { requests: 0, misses: 0 };
    current.requests += 1;
    if (session.matchQuality === "none") current.misses += 1;
    demandMap.set(category, current);
  }
  const demandGaps = Array.from(demandMap.entries())
    .map(([category, value]) => ({ category, ...value }))
    .filter((item) => item.misses > 0)
    .sort((a, b) => b.misses - a.misses || b.requests - a.requests)
    .slice(0, 6);

  return Response.json({
    metrics: {
      products: products.length,
      inventoryUnits,
      lowStock: products.filter((p) => p.inventory < 10).length,
      orders: orders.length,
      distinctOrders: distinctOrderKeys.size,
      paidOrders: paidOrders.length,
      cancelledOrders: cancelledOrders.length,
      checkoutConversionRate: sessions.length ? Math.round((distinctOrderKeys.size / sessions.length) * 100) : null,
      potentialRevenue: Math.round(revenuePaise / 100),
      aiSessions: new Set(audit.map((e: AuditRow) => e.sessionId)).size,
      recommendationHitRate: recommendationOutcomes ? Math.round((hits / recommendationOutcomes) * 100) : null,
      recommendationOutcomes,
      geminiCallsToday,
      geminiDailyLimit,
      demandSessions: sessions.length,
      demandGaps,
    },
    lowStock: products.filter((p) => p.inventory < 10).sort((a, b) => a.inventory - b.inventory),
    recentOrders: orders.slice(0, 5),
  });
}
