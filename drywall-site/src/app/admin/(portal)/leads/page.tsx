import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Building2, Home, Paperclip, Search } from "lucide-react";
import { PageTitle, StatusPill } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/server";
import { formatPhone, timeAgo, usd } from "@/lib/format";
import { LEAD_STATUSES, leadStatusLabel, serviceTypeLabel, type LeadStatusName } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Lead Board" };

type SP = Promise<{ status?: string; type?: string; q?: string }>;

export default async function LeadsPage({ searchParams }: { searchParams: SP }) {
  await requirePage("viewLeads");
  const sp = await searchParams;
  const status = LEAD_STATUSES.includes(sp.status as LeadStatusName) ? (sp.status as LeadStatusName) : undefined;
  const type = sp.type === "BUILDER" || sp.type === "RESIDENTIAL" ? sp.type : undefined;
  const q = (sp.q ?? "").trim().slice(0, 80);

  const base: Prisma.LeadWhereInput = {
    ...(type ? { type } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { companyName: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
            { phone: { contains: q.replace(/\D/g, "") || q } },
          ],
        }
      : {}),
  };

  const [counts, leads] = await Promise.all([
    prisma.lead.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
    prisma.lead.findMany({
      where: { ...base, ...(status ? { status } : {}) },
      orderBy: [{ createdAt: "desc" }],
      take: 200,
      include: { _count: { select: { files: true } } },
    }),
  ]);
  const countFor = (s: LeadStatusName) => counts.find((c) => c.status === s)?._count._all ?? 0;
  const total = counts.reduce((n, c) => n + c._count._all, 0);
  const now = new Date();

  const href = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { status, type, q: q || undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const s = params.toString();
    return `/admin/leads${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageTitle title="Lead Board" subtitle="Goal: call within 1 hour, quote within 24 hours." />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter by status">
        <Link href={href({ status: undefined })} role="tab" aria-selected={!status} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${!status ? "bg-plaster text-carbon-900" : "bg-carbon-800 text-carbon-200"}`}>
          All <span className="opacity-60">{total}</span>
        </Link>
        {LEAD_STATUSES.map((s) => (
          <Link
            key={s}
            href={href({ status: s })}
            role="tab"
            aria-selected={status === s}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap ${status === s ? "bg-safety text-carbon-900" : "bg-carbon-800 text-carbon-200"}`}
          >
            {leadStatusLabel[s]} <span className="opacity-60">{countFor(s)}</span>
          </Link>
        ))}
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex rounded-xl border border-white/10 bg-carbon-800 p-1 text-sm">
          {[
            { v: undefined, l: "All types" },
            { v: "RESIDENTIAL", l: "Homeowners" },
            { v: "BUILDER", l: "Builders" },
          ].map((t) => (
            <Link key={t.l} href={href({ type: t.v })} className={`rounded-lg px-3 py-2 font-semibold ${type === t.v ? "bg-plaster text-carbon-900" : "text-carbon-300"}`}>
              {t.l}
            </Link>
          ))}
        </div>
        <form className="relative flex-1 sm:max-w-sm" action="/admin/leads">
          {status && <input type="hidden" name="status" value={status} />}
          {type && <input type="hidden" name="type" value={type} />}
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-carbon-400" aria-hidden="true" />
          <label htmlFor="q" className="sr-only">
            Search leads
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Search name, company, city, phone" className="field min-h-11 py-2 pl-10" />
        </form>
      </div>

      {leads.length === 0 ? (
        <p className="card-dark p-8 text-center text-carbon-300">No leads match.</p>
      ) : (
        <ul className="grid gap-3">
          {leads.map((l) => {
            const late = l.status === "NEW" && now.getTime() - l.createdAt.getTime() > 60 * 60 * 1000;
            const quoteLate = l.status === "CALLED" && now.getTime() - l.createdAt.getTime() > 24 * 60 * 60 * 1000;
            return (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`} className={`card-dark grid gap-3 p-4 transition hover:border-white/20 sm:grid-cols-[1.5fr_1fr_auto] sm:items-center sm:p-5 ${late ? "border-red-400/50" : ""}`}>
                  <div className="flex min-w-0 items-start gap-3">
                    {l.type === "BUILDER" ? <Building2 className="mt-1 h-5 w-5 shrink-0 text-sky-300" aria-label="Builder" /> : <Home className="mt-1 h-5 w-5 shrink-0 text-safety" aria-label="Homeowner" />}
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {l.name}
                        {l.companyName && <span className="font-normal text-carbon-300"> · {l.companyName}</span>}
                      </p>
                      <p className="truncate text-sm text-carbon-300">
                        {serviceTypeLabel[l.service]} · {l.city} · {formatPhone(l.phone)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-carbon-300">
                    {l._count.files > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Paperclip className="h-4 w-4" aria-hidden="true" /> {l._count.files}
                      </span>
                    )}
                    {l.quoteAmount && <span className="font-semibold text-plaster">{usd(Number(l.quoteAmount))}</span>}
                  </div>
                  <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
                    <StatusPill status={l.status} label={leadStatusLabel[l.status]} />
                    <span className={`text-xs font-semibold ${late || quoteLate ? "text-red-300" : "text-carbon-400"}`}>
                      {timeAgo(l.createdAt, now)}
                      {late && " · CALL NOW"}
                      {quoteLate && " · QUOTE OVERDUE"}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
