import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calculator, FileText, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { LeadNotes, LeadStatusButtons } from "@/components/admin/LeadControls";
import { PageTitle, StatusPill } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/server";
import { dateTime, formatMinutes, formatPhone, usd } from "@/lib/format";
import { leadStatusLabel, serviceTypeLabel, timelineLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Lead" };

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage("viewLeads");
  const { id } = await params;
  const lead = await prisma.lead.findUnique({ where: { id }, include: { files: { orderBy: { createdAt: "asc" } }, job: { select: { id: true, status: true } } } });
  if (!lead) notFound();

  const responseMins = lead.calledAt ? Math.round((lead.calledAt.getTime() - lead.createdAt.getTime()) / 60000) : null;
  const photos = lead.files.filter((f) => f.mimeType.startsWith("image/"));
  const docs = lead.files.filter((f) => !f.mimeType.startsWith("image/"));

  return (
    <>
      <Link href="/admin/leads" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-carbon-300 hover:text-plaster">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Lead board
      </Link>
      <PageTitle
        title={lead.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <StatusPill status={lead.status} label={leadStatusLabel[lead.status]} />
            {lead.type === "BUILDER" ? "Builder / GC" : "Homeowner"} · {serviceTypeLabel[lead.service]} · submitted {dateTime(lead.createdAt)}
          </span>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <a href={`tel:${lead.phone}`} className="btn-quote min-h-11">
              <Phone className="h-5 w-5" aria-hidden="true" /> Call {formatPhone(lead.phone)}
            </a>
            <Link href={`/admin/quote-builder?leadId=${lead.id}`} className="btn-call min-h-11">
              <Calculator className="h-5 w-5 text-safety" aria-hidden="true" /> Build quote
            </Link>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="card-dark p-5">
            <h2 className="mb-3 font-display text-lg font-bold">Move on the board</h2>
            <LeadStatusButtons leadId={lead.id} status={lead.status} />
            {lead.lostReason && <p className="mt-3 text-sm text-red-200">Lost reason: {lead.lostReason}</p>}
          </section>

          <section className="card-dark p-5">
            <h2 className="mb-4 font-display text-lg font-bold">Request</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              {lead.companyName && <Item label="Company" value={lead.companyName} />}
              {lead.projectName && <Item label="Project" value={lead.projectName} />}
              <Item label="Job type" value={serviceTypeLabel[lead.service]} />
              <Item label="Timeline" value={lead.timeline ? timelineLabel[lead.timeline] : "—"} />
              <Item label="Texts OK?" value={lead.smsConsent ? "Yes — opted in" : "No"} />
              <Item label="Auto-text sent" value={lead.autoTextSentAt ? dateTime(lead.autoTextSentAt) : "—"} />
            </dl>
            {lead.notes && (
              <div className="mt-5">
                <p className="field-label">Customer notes</p>
                <p className="rounded-xl bg-carbon-900 p-4 whitespace-pre-wrap text-carbon-200">{lead.notes}</p>
              </div>
            )}
          </section>

          {lead.files.length > 0 && (
            <section className="card-dark p-5">
              <h2 className="mb-4 font-display text-lg font-bold">Files ({lead.files.length})</h2>
              {photos.length > 0 && (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {photos.map((f) => (
                    <li key={f.id}>
                      <a href={`/api/admin/files/${f.id}`} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-white/10">
                        {/* eslint-disable-next-line @next/next/no-img-element -- authenticated private file, not optimizable */}
                        <img src={`/api/admin/files/${f.id}`} alt={f.originalName} className="aspect-square w-full object-cover" loading="lazy" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {docs.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {docs.map((f) => (
                    <li key={f.id}>
                      <a href={`/api/admin/files/${f.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-white/10 bg-carbon-900 p-3 hover:border-safety/50">
                        <FileText className="h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate font-semibold">{f.originalName}</span>
                        <span className="text-xs text-carbon-400">{(f.sizeBytes / 1024 / 1024).toFixed(1)} MB</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className="card-dark p-5">
            <LeadNotes leadId={lead.id} initial={lead.internalNotes ?? ""} />
          </section>
        </div>

        <div className="space-y-6">
          <section className="card-dark p-5">
            <h2 className="mb-4 font-display text-lg font-bold">Contact</h2>
            <ul className="space-y-3">
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-safety" aria-hidden="true" />
                <a href={`tel:${lead.phone}`} className="font-semibold hover:text-safety">
                  {formatPhone(lead.phone)}
                </a>
                <a href={`sms:${lead.phone}`} className="ml-auto inline-flex items-center gap-1 text-sm text-carbon-300 hover:text-plaster">
                  <MessageSquare className="h-4 w-4" aria-hidden="true" /> Text
                </a>
              </li>
              {lead.email && (
                <li className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-safety" aria-hidden="true" />
                  <a href={`mailto:${lead.email}`} className="break-all hover:text-safety">
                    {lead.email}
                  </a>
                </li>
              )}
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-safety" aria-hidden="true" />
                <span>
                  {lead.address ? `${lead.address}, ` : ""}
                  {lead.city}
                  {lead.address && (
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(`${lead.address}, ${lead.city}, OK`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-sm text-safety"
                    >
                      Open in Maps
                    </a>
                  )}
                </span>
              </li>
            </ul>
          </section>

          <section className="card-dark p-5">
            <h2 className="mb-4 font-display text-lg font-bold">Speed to lead</h2>
            <dl className="grid grid-cols-2 gap-4">
              <Item label="First call" value={lead.calledAt ? dateTime(lead.calledAt) : "Not yet"} />
              <Item label="Response time" value={formatMinutes(responseMins)} warn={responseMins !== null && responseMins > 60} />
              <Item label="Quoted" value={lead.quotedAt ? dateTime(lead.quotedAt) : "Not yet"} />
              <Item label="Won" value={lead.wonAt ? dateTime(lead.wonAt) : "—"} />
            </dl>
          </section>

          <section className="card-dark p-5">
            <h2 className="mb-4 font-display text-lg font-bold">Quote</h2>
            {lead.quoteAmount ? (
              <>
                <p className="font-display text-3xl font-black text-safety">{usd(Number(lead.quoteAmount), 2)}</p>
                <p className="text-sm text-carbon-300">Deposit {usd(Number(lead.depositAmount ?? 0), 2)}</p>
                {lead.depositLink && (
                  <a href={lead.depositLink} target="_blank" rel="noreferrer" className="mt-2 block text-sm break-all text-safety underline">
                    Stripe deposit link
                  </a>
                )}
                {lead.quoteSummary && <pre className="mt-4 rounded-xl bg-carbon-900 p-4 font-sans text-sm whitespace-pre-wrap text-carbon-200">{lead.quoteSummary}</pre>}
              </>
            ) : (
              <p className="text-carbon-300">No quote yet.</p>
            )}
            {lead.job && (
              <Link href={`/admin/jobs/${lead.job.id}`} className="btn-call mt-4 min-h-11 w-full">
                Open job & costing →
              </Link>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function Item({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-carbon-400 uppercase">{label}</dt>
      <dd className={`mt-0.5 font-semibold ${warn ? "text-red-300" : ""}`}>{value}</dd>
    </div>
  );
}
