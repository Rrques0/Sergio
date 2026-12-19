"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Calculator, ClipboardList, Download, Gauge, Tags, UserPlus } from "lucide-react";
import { can } from "@/lib/auth/permissions";
import type { Role } from "@/lib/labels";

const ITEMS = [
  { href: "/admin", label: "Dashboard", icon: Gauge, perm: "viewDashboard" },
  { href: "/admin/leads", label: "Lead Board", icon: ClipboardList, perm: "viewLeads" },
  { href: "/admin/quote-builder", label: "Quote Builder", icon: Calculator, perm: "buildQuotes" },
  { href: "/admin/jobs", label: "Jobs & Costing", icon: Briefcase, perm: "viewJobs" },
  { href: "/admin/applicants", label: "Applicants", icon: UserPlus, perm: "viewApplicants" },
  { href: "/admin/price-sheet", label: "Price Sheet", icon: Tags, perm: "editPriceSheet" },
] as const;

export function AdminNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const items = ITEMS.filter((i) => can(role, i.perm));
  return (
    <nav aria-label="Portal" className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:mx-0 lg:flex-col lg:overflow-visible">
      {items.map((i) => {
        const active = i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 font-semibold whitespace-nowrap transition ${active ? "bg-safety text-carbon-900" : "text-carbon-200 hover:bg-white/5 hover:text-plaster"}`}
          >
            <i.icon className="h-5 w-5" aria-hidden="true" />
            {i.label}
          </Link>
        );
      })}
      {can(role, "exportData") && (
        <a href="/api/admin/export/jobs" className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 font-semibold whitespace-nowrap text-carbon-200 hover:bg-white/5 hover:text-plaster">
          <Download className="h-5 w-5" aria-hidden="true" /> Export jobs (CSV)
        </a>
      )}
    </nav>
  );
}
