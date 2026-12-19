import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/admin/ui";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/server";
import { dateOnly, usd } from "@/lib/format";
import { JOB_STATUSES, jobStatusLabel, serviceTypeLabel, type JobStatusName } from "@/lib/labels";
import { grossProfitPerLaborHour } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Jobs & Costing" };

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await requirePage("viewJobs");
  const showMoney = can(session.role, "viewJobFinancials");
  const { status: sp } = await searchParams;
  const status = JOB_STATUSES.includes(sp as JobStatusName) ? (sp as JobStatusName) : undefined;
  const defaultFilter: JobStatusName[] = ["SCHEDULED", "IN_PROGRESS"];

  const jobs = await prisma.job.findMany({
    where: status ? { status } : { status: { in: defaultFilter } },
    include: { lead: { select: { name: true, city: true, service: true, companyName: true } } },
    orderBy: [{ scheduledFor: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    take: 200,
  });

  return (
    <>
      <PageTitle title="Jobs & Job Costing" subtitle={showMoney ? "Log hours, materials, and dump fees. Gross profit per labor hour updates automatically." : "Log your hours and materials for each job."} />
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        <Link href="/admin/jobs" className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${!status ? "bg-plaster text-carbon-900" : "bg-carbon-800 text-carbon-200"}`}>
          Active
        </Link>
        {JOB_STATUSES.map((s) => (
          <Link key={s} href={`/admin/jobs?status=${s}`} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${status === s ? "bg-safety text-carbon-900" : "bg-carbon-800 text-carbon-200"}`}>
            {jobStatusLabel[s]}
          </Link>
        ))}
      </div>

      {jobs.length === 0 ? (
        <p className="card-dark p-8 text-center text-carbon-300">No jobs here. Jobs are created when a lead is marked Won.</p>
      ) : (
        <div className="card-dark overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-white/8 text-xs tracking-wider text-carbon-400 uppercase">
              <tr>
                <th className="px-4 py-3">Job</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Start</th>
                <th className="px-4 py-3 text-right">Hours</th>
                {showMoney && (
                  <>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Gross profit</th>
                    <th className="px-4 py-3 text-right">GP / labor hr</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {jobs.map((j) => {
                const k = grossProfitPerLaborHour({ quotedPrice: Number(j.quotedPrice), materialCost: Number(j.materialCost), dumpFees: Number(j.dumpFees), laborHours: Number(j.laborHours) });
                return (
                  <tr key={j.id} className="hover:bg-white/3">
                    <td className="px-4 py-3">
                      <Link href={`/admin/jobs/${j.id}`} className="font-semibold hover:text-safety">
                        {j.lead.companyName ?? j.lead.name}
                      </Link>
                      <p className="text-xs text-carbon-400">
                        {serviceTypeLabel[j.lead.service]} · {j.lead.city}
                      </p>
                    </td>
                    <td className="px-4 py-3">{jobStatusLabel[j.status]}</td>
                    <td className="px-4 py-3">{j.scheduledFor ? dateOnly(j.scheduledFor) : "—"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{Number(j.laborHours).toFixed(1)}</td>
                    {showMoney && (
                      <>
                        <td className="px-4 py-3 text-right tabular-nums">{usd(Number(j.quotedPrice))}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{usd(k.grossProfit)}</td>
                        <td className="px-4 py-3 text-right font-bold text-safety tabular-nums">{k.perLaborHour === null ? "—" : usd(k.perLaborHour, 2)}</td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
