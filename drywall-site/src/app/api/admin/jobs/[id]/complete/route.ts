import { NextResponse } from "next/server";
import { company } from "@/config/company";
import { requireApi } from "@/lib/auth/server";
import { env } from "@/lib/env";
import { sendSms, smsLink } from "@/lib/integrations/sms";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/**
 * Review machine: one click marks the job and lead complete and queues the
 * Google review text (auto-sent when the customer opted in and a text provider
 * is configured; otherwise returns a one-tap link to send it from a phone).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApi(request, "manageJobs");
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const job = await prisma.job.findUnique({ where: { id }, include: { lead: true } });
  if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });

  const reviewUrl = env().GOOGLE_REVIEW_URL;
  const first = job.lead.name.split(" ")[0];
  const body = `Hi ${first}, thanks for choosing ${company.name}. If you're happy with the work, would you leave us a quick Google review? It helps a family business a lot.${
    reviewUrl ? ` ${reviewUrl}` : ""
  }`;

  const now = new Date();
  await prisma.$transaction([
    prisma.job.update({ where: { id }, data: { status: "COMPLETED", completedAt: job.completedAt ?? now, reviewRequestedAt: now } }),
    prisma.lead.update({ where: { id: job.leadId }, data: { status: "COMPLETED", completedAt: job.lead.completedAt ?? now } }),
  ]);

  let text: { sent: boolean; detail: string };
  if (!job.lead.smsConsent) text = { sent: false, detail: "Customer didn't opt in to texts — ask in person, then send from your phone." };
  else {
    const r = await sendSms(job.lead.phone, body, "review_request");
    text = r.sent ? { sent: true, detail: `Review text sent via ${r.provider}.` } : { sent: false, detail: r.reason };
  }

  return NextResponse.json({
    ok: true,
    text,
    reviewUrlConfigured: Boolean(reviewUrl),
    smsLink: smsLink(job.lead.phone, body),
  });
}
