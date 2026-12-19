import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, CircleDashed } from "lucide-react";
import { unresolvedPlaceholders } from "@/config/company";
import { Kpi, PageTitle, StatusPill } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/server";
import { env } from "@/lib/env";
import { formatMinutes, formatPhone, timeAgo, usd } from "@/lib/format";
import { smsConfigured } from "@/lib/integrations/sms";
import { stripeConfigured } from "@/lib/integrations/stripe";
import { leadStatusLabel, serviceTypeLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getKpiSnapshot } from "@/server/kpis";

export const metadata: Metadata = { title: "Dashboard" };

const WINDOWS = [7, 30, 90] as const;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requirePage("viewDashboard");
  const { days: daysParam } = await searchParams;
  const days = WINDOWS.find((d) => String(d) === daysParam) ?? 7;
  const now = new Date();

  const [k, newLeads] = await Promise.all([
    getKpiSnapshot(days, now),
    prisma.lead.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "asc" }, take: 8 }),
  ]);

  const placeholders = unresolvedPlaceholders();
  const e = env();
  const integrations = [
    { label: "Text messages (OpenPhone / Twilio / webhook)", ok: smsConfigured() },
    { label: "Office alert phone (OFFICE_ALERT_PHONE)", ok: Boolean(e.OFFICE_ALERT_PHONE) },
    { label: "Google review link (GOOGLE_REVIEW_URL)", ok: Boolean(e.GOOGLE_REVIEW_URL) },
    { label: "Stripe deposits (STRIPE_SECRET_KEY)", ok: stripeConfigured() },
  ];

  return (
    <>
      <PageTitle
        title="Weekly KPI Snapshot"
        subtitle={`Last ${days} days`}
        actions={
          <div className="flex rounded-xl border border-white/10 bg-carbon-800 p-1" role="group" aria-label="Time window">
            {WINDOWS.map((d) => (
              <Link
                key={d}
                href={`/admin?days=${d}`}
                aria-current={d === days ? "page" : undefined}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${d === days ? "bg-plaster text-carbon-900" : "text-carbon-300 hover:text-plaster"}`}
              >
                {d}d
              </Link>
            ))}
          </div>
        }
      />

      {k.overdueCalls > 0 && (
        <Link href="/admin/leads?status=NEW" className="mb-6 flex items-center gap-3 rounded-2xl border border-red-400/40 bg-red-500/10 p-4 font-semibold text-red-100">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-300" aria-hidden="true" />
          {k.overdueCalls} lead{k.overdueCalls === 1 ? "" : "s"} waiting more than 1 hour for a call. Call now →
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi label="GP / labor hour" value={k.gpPerLaborHour === null ? "—" : usd(k.gpPerLaborHour, 2)} hint={`${k.completedJobs} completed job(s) · ${k.laborHours} hrs`} tone="accent" />
        <Kpi label="Leads" value={k.leads} hint={`${k.residentialLeads} homeowner · ${k.builderLeads} builder`} />
        <Kpi label="Avg response speed" value={formatMinutes(k.avgResponseMinutes)} hint={k.calledWithinHourPct === null ? "Goal: under 1 hour" : `${k.calledWithinHourPct}% called within 1 hr`} tone={k.avgResponseMinutes !== null && k.avgResponseMinutes > 60 ? "warn" : "default"} />
        <Kpi label="Close rate" value={k.closeRatePct === null ? "—" : `${k.closeRatePct}%`} hint={k.quotedWithinDayPct === null ? "Won ÷ decided quotes" : `${k.quotedWithinDayPct}% quoted within 24 hr`} />
        <Kpi label="Avg job ticket" value={usd(k.avgJobTicket)} hint={`Gross profit ${usd(k.grossProfit)}`} />
      </div>
      <details className="mt-3 text-sm text-carbon-400">
        <summary className="cursor-pointer">How these are calculated</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>GP / labor hour: for jobs completed in the window, (job price − materials − dump fees) ÷ labor hours logged.</li>
          <li>Avg response: time from lead submitted to first call, for leads created in the window.</li>
          <li>Close rate: quotes sent in the window that ended Won/Completed, out of those that are Won/Completed/Lost.</li>
          <li>Avg job ticket: average price of jobs won in the window.</li>
        </ul>
      </details>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="card-dark overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
            <h2 className="font-display text-lg font-bold">Waiting for a call ({k.awaitingCall})</h2>
            <Link href="/admin/leads?status=NEW" className="text-sm font-semibold text-safety">
              Lead board →
            </Link>
          </div>
          {newLeads.length === 0 ? (
            <p className="p-5 text-carbon-300">Nobody waiting. Nice.</p>
          ) : (
            <ul className="divide-y divide-white/8">
              {newLeads.map((l) => {
                const late = now.getTime() - l.createdAt.getTime() > 60 * 60 * 1000;
                return (
                  <li key={l.id}>
                    <Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-white/3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {l.name} <span className="font-normal text-carbon-400">· {l.city}</span>
                        </p>
                        <p className="text-sm text-carbon-300">
                          {serviceTypeLabel[l.service]} · {formatPhone(l.phone)}
                        </p>
                      </div>
                      <div className="text-right">
                        <StatusPill status={l.status} label={leadStatusLabel[l.status]} />
                        <p className={`mt-1 text-xs font-semibold ${late ? "text-red-300" : "text-carbon-400"}`}>{timeAgo(l.createdAt, now)}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card-dark p-5">
          <h2 className="font-display text-lg font-bold">Launch checklist</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {integrations.map((i) => (
              <li key={i.label} className="flex items-start gap-2">
                {i.ok ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" aria-label="Configured" /> : <CircleDashed className="h-5 w-5 shrink-0 text-carbon-400" aria-label="Not configured" />}
                <span className={i.ok ? "text-carbon-200" : "text-carbon-400"}>{i.label}</span>
              </li>
            ))}
          </ul>
          {placeholders.length > 0 ? (
            <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4">
              <p className="font-semibold text-amber-100">Still placeholders in src/config/company.ts:</p>
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-amber-100/90">
                {placeholders.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-5 flex items-center gap-2 text-sm text-emerald-200">
              <CheckCircle2 className="h-5 w-5" /> Business details are filled in.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
