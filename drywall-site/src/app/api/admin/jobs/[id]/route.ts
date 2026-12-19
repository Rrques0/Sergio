import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireApi } from "@/lib/auth/server";
import { badRequest, zodFieldErrors } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { jobUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApi(request, "manageJobs");
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const parsed = jobUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid update.", zodFieldErrors(parsed.error));

  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });

  const { status, quotedPrice, scheduledFor, notes } = parsed.data;
  const data: Prisma.JobUpdateInput = {};
  if (quotedPrice !== undefined) data.quotedPrice = quotedPrice;
  if (notes !== undefined) data.notes = notes || null;
  if (scheduledFor !== undefined) data.scheduledFor = scheduledFor ? new Date(`${scheduledFor}T12:00:00Z`) : null;
  if (status && status !== job.status) {
    data.status = status;
    data.completedAt = status === "COMPLETED" ? new Date() : null;
  }
  await prisma.job.update({ where: { id }, data });
  return NextResponse.json({ ok: true });
}
