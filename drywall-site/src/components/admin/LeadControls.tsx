"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { LEAD_STATUSES, leadStatusLabel, type LeadStatusName } from "@/lib/labels";
import { adminFetch } from "./api";

export function LeadStatusButtons({ leadId, status }: { leadId: string; status: LeadStatusName }) {
  const router = useRouter();
  const [busy, setBusy] = useState<LeadStatusName | null>(null);
  const [error, setError] = useState<string>();

  async function setStatus(next: LeadStatusName) {
    let lostReason: string | undefined;
    if (next === "LOST") {
      const reason = window.prompt("Why was this lead lost? (price, timing, went with someone else…)");
      if (reason === null) return;
      lostReason = reason;
    }
    setBusy(next);
    setError(undefined);
    try {
      await adminFetch(`/api/admin/leads/${leadId}`, "PATCH", { status: next, lostReason });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {LEAD_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            disabled={busy !== null || s === status}
            onClick={() => setStatus(s)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
              s === status ? "border-safety bg-safety text-carbon-900" : "border-white/12 bg-carbon-900 text-carbon-200 hover:border-white/30"
            }`}
          >
            {busy === s && <Loader2 className="h-4 w-4 animate-spin" />}
            {leadStatusLabel[s]}
          </button>
        ))}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

export function LeadNotes({ leadId, initial }: { leadId: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  return (
    <div>
      <label htmlFor="internalNotes" className="field-label">
        Internal notes (team only)
      </label>
      <textarea id="internalNotes" className="field min-h-28" value={value} maxLength={5000} onChange={(e) => setValue(e.target.value)} />
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          className="btn-call min-h-10 text-sm"
          disabled={state === "saving"}
          onClick={async () => {
            setState("saving");
            try {
              await adminFetch(`/api/admin/leads/${leadId}`, "PATCH", { internalNotes: value });
              setState("saved");
            } catch {
              setState("error");
            }
          }}
        >
          Save notes
        </button>
        {state === "saved" && <span className="text-sm text-emerald-300">Saved</span>}
        {state === "error" && <span className="text-sm text-red-300">Couldn&apos;t save</span>}
      </div>
    </div>
  );
}
