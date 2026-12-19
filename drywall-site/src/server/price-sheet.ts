import "server-only";
import { prisma } from "@/lib/prisma";
import { defaultPriceSheet } from "@/lib/price-sheet-defaults";
import type { PriceItem } from "@/lib/pricing";

/** Inserts any missing default rows. Never touches rows that already exist. */
export async function ensureDefaultPriceSheet(): Promise<void> {
  await prisma.priceSheetItem.createMany({
    data: defaultPriceSheet.map((d) => ({ ...d, amount: d.amount })),
    skipDuplicates: true,
  });
}

export type PriceSheetRow = PriceItem & { id: string; description: string | null; active: boolean; sortOrder: number };

export async function getPriceSheet(opts: { activeOnly: boolean }): Promise<PriceSheetRow[]> {
  let rows = await prisma.priceSheetItem.findMany({ orderBy: [{ category: "asc" }, { sortOrder: "asc" }] });
  if (rows.length === 0) {
    await ensureDefaultPriceSheet();
    rows = await prisma.priceSheetItem.findMany({ orderBy: [{ category: "asc" }, { sortOrder: "asc" }] });
  }
  return rows
    .filter((r) => !opts.activeOnly || r.active)
    .map((r) => ({
      id: r.id,
      key: r.key,
      category: r.category,
      label: r.label,
      unit: r.unit,
      amount: Number(r.amount),
      description: r.description,
      active: r.active,
      sortOrder: r.sortOrder,
    }));
}
