import "server-only";
import { prisma } from "@/lib/prisma";
import { grossProfitPerLaborHour, roundCents } from "@/lib/pricing";

export type KpiSnapshot = {
  days: number;
  leads: number;
  residentialLeads: number;
  builderLeads: number;
  avgResponseMinutes: number | null;
  calledWithinHourPct: number | null;
  quotedWithinDayPct: number | null;
  closeRatePct: number | null;
  avgJobTicket: number | null;
  completedJobs: number;
  grossProfit: number;
  laborHours: number;
  gpPerLaborHour: number | null;
  awaitingCall: number;
  overdueCalls: number;
};

const HOUR = 60 * 60 * 1000;

/**
 * Definitions (shown in the dashboard):
 * - Leads: created in the window.
 * - Avg response: created → first call, for leads created in the window that were called.
 * - Close rate: of leads quoted in the window that have been decided, % Won/Completed vs Lost.
 * - Avg job ticket: average quoted price of jobs created (won) in the window.
 * - GP / labor hour: for jobs completed in the window, (price − materials − dump fees) ÷ labor hours.
 */
export async function getKpiSnapshot(days: number, now = new Date()): Promise<KpiSnapshot> {
  const since = new Date(now.getTime() - days * 24 * HOUR);

  const [leads, quoted, jobsWon, jobsCompleted, awaitingCall] = await Promise.all([
    prisma.lead.findMany({ where: { createdAt: { gte: since } }, select: { type: true, createdAt: true, calledAt: true, quotedAt: true } }),
    prisma.lead.findMany({ where: { quotedAt: { gte: since } }, select: { status: true } }),
    prisma.job.findMany({ where: { createdAt: { gte: since }, status: { not: "CANCELED" } }, select: { quotedPrice: true } }),
    prisma.job.findMany({
      where: { status: "COMPLETED", completedAt: { gte: since } },
      select: { quotedPrice: true, materialCost: true, dumpFees: true, laborHours: true },
    }),
    prisma.lead.findMany({ where: { status: "NEW" }, select: { createdAt: true } }),
  ]);

  const called = leads.filter((l) => l.calledAt);
  const responseMins = called.map((l) => (l.calledAt!.getTime() - l.createdAt.getTime()) / 60000);
  const avgResponseMinutes = responseMins.length ? Math.round(responseMins.reduce((a, b) => a + b, 0) / responseMins.length) : null;
  const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : null);

  const decided = quoted.filter((l) => l.status === "WON" || l.status === "COMPLETED" || l.status === "LOST");
  const won = decided.filter((l) => l.status !== "LOST");

  let grossProfit = 0;
  let laborHours = 0;
  for (const j of jobsCompleted) {
    const k = grossProfitPerLaborHour({
      quotedPrice: Number(j.quotedPrice),
      materialCost: Number(j.materialCost),
      dumpFees: Number(j.dumpFees),
      laborHours: Number(j.laborHours),
    });
    grossProfit += k.grossProfit;
    laborHours += Number(j.laborHours);
  }

  return {
    days,
    leads: leads.length,
    residentialLeads: leads.filter((l) => l.type === "RESIDENTIAL").length,
    builderLeads: leads.filter((l) => l.type === "BUILDER").length,
    avgResponseMinutes,
    calledWithinHourPct: pct(responseMins.filter((m) => m <= 60).length, leads.length),
    quotedWithinDayPct: pct(leads.filter((l) => l.quotedAt && l.quotedAt.getTime() - l.createdAt.getTime() <= 24 * HOUR).length, leads.length),
    closeRatePct: pct(won.length, decided.length),
    avgJobTicket: jobsWon.length ? roundCents(jobsWon.reduce((s, j) => s + Number(j.quotedPrice), 0) / jobsWon.length) : null,
    completedJobs: jobsCompleted.length,
    grossProfit: roundCents(grossProfit),
    laborHours: roundCents(laborHours),
    gpPerLaborHour: laborHours > 0 ? roundCents(grossProfit / laborHours) : null,
    awaitingCall: awaitingCall.length,
    overdueCalls: awaitingCall.filter((l) => now.getTime() - l.createdAt.getTime() > HOUR).length,
  };
}
