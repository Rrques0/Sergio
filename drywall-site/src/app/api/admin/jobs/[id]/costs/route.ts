import { NextResponse } from "next/server";
import { requireApi } from "@/lib/auth/server";
import { badRequest, zodFieldErrors } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { costEntrySchema } from "@/lib/validation";

export const runtime = "nodejs";

/** Logs labor hours, materials, and dump fees; keeps the job's running totals in the same transaction. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApi(request, "logJobCosts");
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const parsed = costEntrySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Check the numbers and try again.", zodFieldErrors(parsed.error));
  const { laborHours, materialCost, dumpFees, note, workDate } = parsed.data;
  if (laborHours === 0 && materialCost === 0 && dumpFees === 0) return badRequest("Enter hours, materials, or dump fees.");

  const job = await prisma.job.findUnique({ where: { id }, select: { id: true } });
  if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });

  await prisma.$transaction([
    prisma.jobCostEntry.create({
      data: {
        jobId: id,
        laborHours,
        materialCost,
        dumpFees,
        note: note || null,
        workDate: workDate ? new Date(`${workDate}T12:00:00Z`) : new Date(),
        loggedByRole: auth.session.role,
      },
    }),
    prisma.job.update({
      where: { id },
      data: {
        laborHours: { increment: laborHours },
        materialCost: { increment: materialCost },
        dumpFees: { increment: dumpFees },
      },
    }),
    prisma.job.updateMany({ where: { id, status: "SCHEDULED" }, data: { status: "IN_PROGRESS" } }),
  ]);
  return NextResponse.json({ ok: true }, { status: 201 });
}
