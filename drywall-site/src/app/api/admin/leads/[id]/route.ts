import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireApi } from "@/lib/auth/server";
import { badRequest, zodFieldErrors } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { leadUpdateSchema } from "@/lib/validation";
import { ensureJobForLead } from "@/server/jobs";

export const runtime = "nodejs";

/** Moves a lead across the board and stamps the speed-to-lead timestamps used by the KPI snapshot. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApi(request, "manageLeads");
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const parsed = leadUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid update.", zodFieldErrors(parsed.error));

  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });

  const now = new Date();
  const data: Prisma.LeadUpdateInput = {};
  const { status, internalNotes, lostReason } = parsed.data;
  if (internalNotes !== undefined) data.internalNotes = internalNotes || null;
  if (lostReason !== undefined) data.lostReason = lostReason || null;

  if (status && status !== lead.status) {
    data.status = status;
    if (status !== "NEW" && status !== "LOST" && !lead.calledAt) data.calledAt = now;
    if ((status === "QUOTED" || status === "WON" || status === "COMPLETED") && !lead.quotedAt) data.quotedAt = now;
    if ((status === "WON" || status === "COMPLETED") && !lead.wonAt) data.wonAt = now;
    if (status === "LOST") data.lostAt = now;
    if (status === "COMPLETED") data.completedAt = now;
  }

  await prisma.lead.update({ where: { id }, data });

  if (status === "WON" || status === "COMPLETED") {
    const jobId = await ensureJobForLead(id);
    if (status === "COMPLETED" && jobId) {
      await prisma.job.updateMany({ where: { id: jobId, status: { not: "COMPLETED" } }, data: { status: "COMPLETED", completedAt: now } });
    }
  }
  return NextResponse.json({ ok: true });
}
