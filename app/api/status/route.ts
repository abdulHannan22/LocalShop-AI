import { getRuntimeValue } from "../../../lib/runtime-env";
import { getActor } from "../../../lib/authz";
import { prisma } from "../../../lib/prisma";

export async function GET(request: Request) {
  const actor = await getActor(request);
  const merchant = actor?.merchantId
    ? await prisma.merchant.findUnique({ where: { id: actor.merchantId }, select: { name: true, slug: true, tagline: true, description: true, logoUrl: true } })
    : null;
  return Response.json({
    actor,
    merchant,
    integrations: {
      gemini: Boolean(getRuntimeValue("GEMINI_API_KEY")),
      razorpay: Boolean(getRuntimeValue("RAZORPAY_KEY_ID") && getRuntimeValue("RAZORPAY_KEY_SECRET")),
      webhook: Boolean(getRuntimeValue("RAZORPAY_WEBHOOK_SECRET")),
    },
    storage: "Prisma Postgres (Neon)",
  });
}
