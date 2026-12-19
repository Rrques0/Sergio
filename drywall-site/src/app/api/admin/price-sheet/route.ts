import { NextResponse } from "next/server";
import { requireApi } from "@/lib/auth/server";
import { badRequest, zodFieldErrors } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { priceSheetUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PUT(request: Request) {
  const auth = await requireApi(request, "editPriceSheet");
  if (!auth.ok) return auth.response;
  const parsed = priceSheetUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Check the price sheet values.", zodFieldErrors(parsed.error));

  await prisma.$transaction(parsed.data.items.map((i) => prisma.priceSheetItem.update({ where: { id: i.id }, data: { amount: i.amount, active: i.active } })));
  return NextResponse.json({ ok: true });
}
