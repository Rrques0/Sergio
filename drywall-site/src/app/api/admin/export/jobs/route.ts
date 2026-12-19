import { requireApi } from "@/lib/auth/server";
import { serviceTypeLabel } from "@/lib/labels";
import { formatPhone } from "@/lib/format";
import { grossProfitPerLaborHour } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/** Escapes a CSV cell and neutralizes spreadsheet formula injection. */
function cell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV of jobs for QuickBooks Online import (Sales receipts / invoices) and job-costing review. */
export async function GET(request: Request) {
  const auth = await requireApi(request, "exportData");
  if (!auth.ok) return auth.response;

  const jobs = await prisma.job.findMany({ include: { lead: true }, orderBy: { createdAt: "desc" } });
  const header = ["Job ID", "Customer", "Company", "Phone", "Email", "City", "Service", "Status", "Created", "Completed", "Quoted Price", "Labor Hours", "Material Cost", "Dump Fees", "Gross Profit", "GP per Labor Hour"];
  const rows = jobs.map((j) => {
    const k = grossProfitPerLaborHour({ quotedPrice: Number(j.quotedPrice), materialCost: Number(j.materialCost), dumpFees: Number(j.dumpFees), laborHours: Number(j.laborHours) });
    return [
      j.id,
      j.lead.name,
      j.lead.companyName,
      formatPhone(j.lead.phone),
      j.lead.email,
      j.lead.city,
      serviceTypeLabel[j.lead.service],
      j.status,
      j.createdAt.toISOString().slice(0, 10),
      j.completedAt?.toISOString().slice(0, 10),
      Number(j.quotedPrice).toFixed(2),
      Number(j.laborHours).toFixed(2),
      Number(j.materialCost).toFixed(2),
      Number(j.dumpFees).toFixed(2),
      k.grossProfit.toFixed(2),
      k.perLaborHour?.toFixed(2) ?? "",
    ];
  });
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="jobs-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
