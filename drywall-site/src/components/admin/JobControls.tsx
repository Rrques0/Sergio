"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Loader2, MessageSquare, Plus, Star } from "lucide-react";
import { JOB_STATUSES, jobStatusLabel, type JobStatusName } from "@/lib/labels";
import { adminFetch } from "./api";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });

export function CostEntryForm({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [hours, setHours] = useState("");
  const [materials, setMaterials] = useState("");
  const [dump, setDump] = useState("");
  const [note, setNote] = useState("");
  const [workDate, setWorkDate] = useState(today());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(undefined);
    try {
      await adminFetch(`/api/admin/jobs/${jobId}/costs`, "POST", {
        laborHours: Number(hours || 0),
        materialCost: Number(materials || 0),
        dumpFees: Number(dump || 0),
        note: note || undefined,
        workDate,
      });
      setHours("");
      setMaterials("");
      setDump("");
      setNote("");
      setMsg({ ok: true, text: "Logged." });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Couldn't log that." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label htmlFor="hours" className="field-label">
            Labor hours
          </label>
          <input id="hours" type="number" step="0.25" min="0" inputMode="decimal" className="field" value={hours} onChange={(e) => setHours(e.target.value)} />
        </div>
        <div>
          <label htmlFor="materials" className="field-label">
            Materials $
          </label>
          <input id="materials" type="number" step="0.01" min="0" inputMode="decimal" className="field" value={materials} onChange={(e) => setMaterials(e.target.value)} />
        </div>
        <div>
          <label htmlFor="dump" className="field-label">
            Dump fees $
          </label>
          <input id="dump" type="number" step="0.01" min="0" inputMode="decimal" className="field" value={dump} onChange={(e) => setDump(e.target.value)} />
        </div>
        <div>
          <label htmlFor="workDate" className="field-label">
            Date
          </label>
          <input id="workDate" type="date" className="field" value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
        </div>
      </div>
      <div>
        <label htmlFor="note" className="field-label">
          Note
        </label>
        <input id="note" className="field" maxLength={500} placeholder="Who worked, what got done, supply run…" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className="btn-quote min-h-12" disabled={busy}>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />} Log entry
        </button>
        {msg && <span className={msg.ok ? "text-sm text-emerald-300" : "text-sm text-red-300"}>{msg.text}</span>}
      </div>
    </form>
  );
}

export function JobEditForm({ jobId, status, quotedPrice, scheduledFor, notes }: { jobId: string; status: JobStatusName; quotedPrice: number; scheduledFor: string; notes: string }) {
  const router = useRouter();
  const [s, setS] = useState(status);
  const [price, setPrice] = useState(String(quotedPrice));
  const [date, setDate] = useState(scheduledFor);
  const [n, setN] = useState(notes);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(undefined);
    try {
      await adminFetch(`/api/admin/jobs/${jobId}`, "PATCH", { status: s, quotedPrice: Number(price || 0), scheduledFor: date, notes: n });
      setMsg({ ok: true, text: "Saved." });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Couldn't save." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="jobStatus" className="field-label">
            Status
          </label>
          <select id="jobStatus" className="field" value={s} onChange={(e) => setS(e.target.value as JobStatusName)}>
            {JOB_STATUSES.map((js) => (
              <option key={js} value={js}>
                {jobStatusLabel[js]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="price" className="field-label">
            Job price $ (incl. change orders)
          </label>
          <input id="price" type="number" step="0.01" min="0" className="field" value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <div>
          <label htmlFor="scheduled" className="field-label">
            Scheduled start
          </label>
          <input id="scheduled" type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <div>
        <label htmlFor="jobNotes" className="field-label">
          Job notes
        </label>
        <textarea id="jobNotes" className="field min-h-24" value={n} maxLength={5000} onChange={(e) => setN(e.target.value)} />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className="btn-call min-h-11" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save job
        </button>
        {msg && <span className={msg.ok ? "text-sm text-emerald-300" : "text-sm text-red-300"}>{msg.text}</span>}
      </div>
    </form>
  );
}

type CompleteResult = { text: { sent: boolean; detail: string }; reviewUrlConfigured: boolean; smsLink: string };

export function CompleteAndReviewButton({ jobId, reviewRequestedAt }: { jobId: string; reviewRequestedAt: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CompleteResult>();
  const [error, setError] = useState<string>();

  async function run() {
    if (reviewRequestedAt && !window.confirm("A review request was already queued for this job. Queue it again?")) return;
    setBusy(true);
    setError(undefined);
    try {
      const r = await adminFetch<CompleteResult>(`/api/admin/jobs/${jobId}/complete`, "POST", {});
      setResult(r);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't complete the job.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={run} disabled={busy} className="btn-quote w-full min-h-13 text-base">
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Star className="h-5 w-5" />} Mark Complete & Queue Google Review Text
      </button>
      {error && <p className="field-error">{error}</p>}
      {result && (
        <div className="mt-3 space-y-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm" role="status">
          <p className="flex items-center gap-2 font-semibold text-emerald-200">
            <CheckCircle2 className="h-4 w-4" /> Job and lead marked complete.
          </p>
          <p className={result.text.sent ? "text-emerald-200" : "text-amber-200"}>{result.text.detail}</p>
          {!result.reviewUrlConfigured && <p className="text-amber-200">Set GOOGLE_REVIEW_URL so the text includes your review link.</p>}
          {!result.text.sent && (
            <a href={result.smsLink} className="btn-call min-h-11 w-full text-[15px]">
              <MessageSquare className="h-5 w-5 text-safety" /> Send review text from your phone
            </a>
          )}
        </div>
      )}
    </div>
  );
}
