import type { ReactNode } from "react";
import type { LeadStatusName } from "@/lib/labels";

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
      <div>
        <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-carbon-300">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

const STATUS_STYLE: Record<LeadStatusName, string> = {
  NEW: "bg-safety text-carbon-900",
  CALLED: "bg-sky-400/15 text-sky-200 ring-1 ring-sky-400/30",
  QUOTED: "bg-violet-400/15 text-violet-200 ring-1 ring-violet-400/30",
  WON: "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/30",
  COMPLETED: "bg-white/10 text-plaster ring-1 ring-white/20",
  LOST: "bg-red-400/10 text-red-200 ring-1 ring-red-400/25",
};

export function StatusPill({ status, label }: { status: LeadStatusName; label: string }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${STATUS_STYLE[status]}`}>{label}</span>;
}

export function Kpi({ label, value, hint, tone = "default" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "default" | "accent" | "warn" }) {
  return (
    <div className={`rounded-2xl border p-5 ${tone === "accent" ? "border-safety/50 bg-safety/10" : tone === "warn" ? "border-amber-400/40 bg-amber-400/10" : "border-white/8 bg-carbon-800"}`}>
      <p className="text-sm font-semibold text-carbon-300">{label}</p>
      <p className={`mt-1 font-display text-3xl font-black tabular-nums ${tone === "accent" ? "text-safety" : ""}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-carbon-400">{hint}</p>}
    </div>
  );
}
