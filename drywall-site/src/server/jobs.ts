import "server-only";
import { prisma } from "@/lib/prisma";

/** Creates the Job for a won lead if it doesn't exist yet. Price starts at the latest quote. */
export async function ensureJobForLead(leadId: string) {
  const lead = await prisma.lead.findUnique({ where: { id: leadId }, select: { quoteAmount: true, job: { select: { id: true } } } });
  if (!lead) return null;
  if (lead.job) return lead.job.id;
  const job = await prisma.job.create({ data: { leadId, quotedPrice: lead.quoteAmount ?? 0 } });
  return job.id;
}
