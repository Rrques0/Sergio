import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, MapPin, Phone } from "lucide-react";
import { CompleteAndReviewButton, CostEntryForm, JobEditForm } from "@/components/admin/JobControls";
import { Kpi, PageTitle } from "@/components/admin/ui";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/server";
import { dateOnly, dateTime, formatPhone, usd } from "@/lib/format";
import { jobStatusLabel, serviceTypeLabel } from "@/lib/labels";
import { grossProfitPerLaborHour } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Job" };

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePage("viewJobs");
  const showMoney = can(session.role, "viewJobFinancials");
  const manage = can(session.role, "manageJobs");
  const { id } = await params;

  const job = await prisma.job.findUnique({
    where: { id },
    include: { lead: { include: { files: true } }, costEntries: { orderBy: [{ workDate: "desc" }, { createdAt: "desc" }] } },
  });
  if (!job) notFound();

  const totals = { quotedPrice: Number(job.quotedPrice), materialCost: Number(job.materialCost), dumpFees: Number(job.dumpFees), laborHours: Number(job.laborHours) };
  const k = grossProfitPerLaborHour(totals);

  return (
    <>
      <Link href="/admin/jobs" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-carbon-300 hover:text-plaster">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Jobs
      </Link>
      <PageTitle
        title={job.lead.companyName ?? job.lead.name}
        subtitle={`${serviceTypeLabel[job.lead.service]} · ${job.lead.city} · ${jobStatusLabel[job.status]}${job.scheduledFor ? ` · starts ${dateOnly(job.scheduledFor)}` : ""}`}
        actions={
          <a href={`tel:${job.lead.phone}`} className="btn-call min-h-11">
            <Phone className="h-5 w-5 text-safety" aria-hidden="true" /> {formatPhone(job.lead.phone)}
          </a>
        }
      />

      {showMoney ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Kpi label="GP / labor hour" value={k.perLaborHour === null ? "—" : usd(k.perLaborHour, 2)} tone="accent" hint="(price − materials − dump) ÷ hours" />
          <Kpi label="Job price" value={usd(totals.quotedPrice)} />
          <Kpi label="Gross profit" value={usd(k.grossProfit)} />
          <Kpi label="Labor hours" value={totals.laborHours.toFixed(1)} />
          <Kpi label="Materials + dump" value={usd(totals.materialCost + totals.dumpFees)} />
        </div>
      ) : (
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <Kpi label="Labor hours logged" value={totals.laborHours.toFixed(1)} />
          <Kpi label="Entries" value={job.costEntries.length} />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="card-dark p-5">
            <h2 className="mb-4 font-display text-lg font-bold">Log labor & costs</h2>
            <CostEntryForm jobId={job.id} />
          </section>

          <section className="card-dark overflow-x-auto">
            <h2 className="border-b border-white/8 px-5 py-4 font-display text-lg font-bold">Cost log</h2>
            {job.costEntries.length === 0 ? (
              <p className="p-5 text-carbon-300">Nothing logged yet.</p>
            ) : (
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="text-xs tracking-wider text-carbon-400 uppercase">
                  <tr>
                    <th className="px-5 py-2">Date</th>
                    <th className="px-5 py-2 text-right">Hours</th>
                    <th className="px-5 py-2 text-right">Materials</th>
                    <th className="px-5 py-2 text-right">Dump</th>
                    <th className="px-5 py-2">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {job.costEntries.map((c) => (
                    <tr key={c.id}>
                      <td className="px-5 py-3 whitespace-nowrap">{dateOnly(c.workDate)}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{Number(c.laborHours).toFixed(2)}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{usd(Number(c.materialCost), 2)}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{usd(Number(c.dumpFees), 2)}</td>
                      <td className="px-5 py-3 text-carbon-300">
                        {c.note}
                        <span className="ml-2 text-xs text-carbon-500">({c.loggedByRole.toLowerCase()})</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <div className="space-y-6">
          {manage && (
            <section className="card-dark p-5">
              <h2 className="mb-2 font-display text-lg font-bold">Review machine</h2>
              <p className="mb-4 text-sm text-carbon-300">
                {job.reviewRequestedAt ? `Review text queued ${dateTime(job.reviewRequestedAt)}.` : "When the walkthrough is done, close the job and ask for the review while the customer is happy."}
              </p>
              <CompleteAndReviewButton jobId={job.id} reviewRequestedAt={job.reviewRequestedAt?.toISOString() ?? null} />
            </section>
          )}

          {manage && (
            <section className="card-dark p-5">
              <h2 className="mb-4 font-display text-lg font-bold">Job details</h2>
              <JobEditForm
                jobId={job.id}
                status={job.status}
                quotedPrice={totals.quotedPrice}
                scheduledFor={job.scheduledFor ? job.scheduledFor.toISOString().slice(0, 10) : ""}
                notes={job.notes ?? ""}
              />
            </section>
          )}

          <section className="card-dark p-5">
            <h2 className="mb-3 font-display text-lg font-bold">Site</h2>
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-safety" aria-hidden="true" />
              {job.lead.address ? `${job.lead.address}, ${job.lead.city}` : job.lead.city}
            </p>
            {job.notes && !manage && <p className="mt-3 rounded-xl bg-carbon-900 p-3 whitespace-pre-wrap text-carbon-200">{job.notes}</p>}
            {job.lead.files.length > 0 && (
              <ul className="mt-4 grid grid-cols-3 gap-2">
                {job.lead.files.map((f) => (
                  <li key={f.id}>
                    <a href={`/api/admin/files/${f.id}`} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-white/10">
                      {f.mimeType.startsWith("image/") ? (
                        // eslint-disable-next-line @next/next/no-img-element -- authenticated private file
                        <img src={`/api/admin/files/${f.id}`} alt={f.originalName} className="aspect-square w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="flex aspect-square flex-col items-center justify-center gap-1 p-2 text-center text-xs">
                          <FileText className="h-6 w-6 text-safety" aria-hidden="true" />
                          <span className="line-clamp-2 break-all">{f.originalName}</span>
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {can(session.role, "viewLeads") && (
              <Link href={`/admin/leads/${job.leadId}`} className="mt-4 inline-block text-sm font-semibold text-safety">
                Open lead →
              </Link>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
