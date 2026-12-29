import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    await prisma.$queryRaw`SELECT merchant_id, key FROM retail_entries LIMIT 0`;
    return Response.json({ status: "ok", database: "ok", service: "localshop-ai" }, { headers });
  } catch {
    return Response.json({ status: "degraded", database: "unavailable", service: "localshop-ai" }, { status: 503, headers });
  }
}
