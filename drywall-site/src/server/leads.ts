import "server-only";
import type { FileKind, Prisma } from "@prisma/client";
import { company } from "@/config/company";
import { env } from "@/lib/env";
import { serviceTypeLabel } from "@/lib/labels";
import { sendSms } from "@/lib/integrations/sms";
import { prisma } from "@/lib/prisma";
import { deleteUpload, saveUpload, type ValidatedUpload } from "@/lib/storage";

/** Writes files to the volume, then the lead + file rows in one transaction. Cleans up files if the DB write fails. */
export async function createLeadWithFiles(data: Prisma.LeadCreateInput, uploads: ValidatedUpload[], kind: FileKind) {
  const saved: Awaited<ReturnType<typeof saveUpload>>[] = [];
  try {
    for (const u of uploads) saved.push(await saveUpload(u));
    return await prisma.lead.create({
      data: { ...data, files: { create: saved.map((s) => ({ ...s, kind })) } },
      select: { id: true, name: true, phone: true, city: true, service: true, type: true, smsConsent: true, timeline: true, companyName: true },
    });
  } catch (err) {
    await Promise.all(saved.map((s) => deleteUpload(s.storedName).catch(() => undefined)));
    throw err;
  }
}

/** Speed-to-lead: auto-text the customer (if they opted in) and alert the office. Runs after the response is sent. */
export async function notifyNewLead(lead: Awaited<ReturnType<typeof createLeadWithFiles>>) {
  const e = env();
  const jobs: Promise<unknown>[] = [];
  const first = lead.name.split(" ")[0];

  if (lead.smsConsent) {
    const body = `Hi ${first}, this is ${company.name}. We got your drywall request. A construction manager will call you within ${company.promises.callBackWithin}.${
      company.phone.e164 ? ` Urgent water damage? Call ${company.phone.display}.` : ""
    } Reply STOP to opt out.`;
    jobs.push(
      sendSms(lead.phone, body, "lead_auto_reply").then(async (r) => {
        if (r.sent) await prisma.lead.update({ where: { id: lead.id }, data: { autoTextSentAt: new Date() } });
      }),
    );
  }

  if (e.OFFICE_ALERT_PHONE) {
    const who = lead.type === "BUILDER" ? `BUILDER ${lead.companyName ?? ""}`.trim() : "Homeowner";
    const body = `New lead (${who}): ${lead.name}, ${lead.city} — ${serviceTypeLabel[lead.service]}${lead.timeline === "ASAP" ? " — ASAP" : ""}. Call ${lead.phone}. ${e.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/admin/leads/${lead.id}`;
    jobs.push(sendSms(e.OFFICE_ALERT_PHONE, body, "office_alert"));
  }

  await Promise.allSettled(jobs);
}
