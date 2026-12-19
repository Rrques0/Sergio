import { NextResponse } from "next/server";
import { requireApi } from "@/lib/auth/server";
import { badRequest } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { applicantUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApi(request, "viewApplicants");
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const parsed = applicantUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid status.");
  const updated = await prisma.applicant.updateMany({ where: { id }, data: { status: parsed.data.status } });
  if (updated.count === 0) return NextResponse.json({ error: "Applicant not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
