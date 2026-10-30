import { can, getActor } from "../../../../lib/authz";
import { prisma } from "../../../../lib/prisma";

function clean(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : null;
}

export async function GET(request: Request) {
  const actor = await getActor(request);
  if (!actor?.merchantId || !can(actor, "catalogue:write")) {
    return Response.json({ error: "Merchant owner access is required." }, { status: actor ? 403 : 401 });
  }
  const merchant = await prisma.merchant.findUnique({
    where: { id: actor.merchantId },
    select: { name: true, slug: true, tagline: true, description: true, logoUrl: true },
  });
  return merchant ? Response.json({ settings: merchant }) : Response.json({ error: "Store not found." }, { status: 404 });
}

export async function PATCH(request: Request) {
  const actor = await getActor(request);
  if (!actor?.merchantId || !can(actor, "catalogue:write")) {
    return Response.json({ error: "Merchant owner access is required." }, { status: actor ? 403 : 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const name = clean(body.name, 100);
  const tagline = clean(body.tagline, 160);
  const description = clean(body.description, 500);
  const logoUrl = clean(body.logoUrl, 500);
  if (!name || (logoUrl && !/^https:\/\/\S+$/.test(logoUrl))) {
    return Response.json({ error: "Store name is required and logo URL must use HTTPS." }, { status: 400 });
  }
  const merchant = await prisma.merchant.update({
    where: { id: actor.merchantId },
    data: { name, tagline, description, logoUrl },
    select: { name: true, slug: true, tagline: true, description: true, logoUrl: true },
  });
  return Response.json({ settings: merchant });
}
