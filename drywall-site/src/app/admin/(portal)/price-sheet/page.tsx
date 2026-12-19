import type { Metadata } from "next";
import { PriceSheetEditor } from "@/components/admin/PriceSheetEditor";
import { PageTitle } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/server";
import { getPriceSheet } from "@/server/price-sheet";

export const metadata: Metadata = { title: "Price Sheet" };

export default async function PriceSheetPage() {
  await requirePage("editPriceSheet");
  const rows = await getPriceSheet({ activeOnly: false });
  return (
    <>
      <PageTitle title="Price Sheet" subtitle="Base rates and multipliers the quote builder uses. Owner only." />
      <PriceSheetEditor rows={rows} />
    </>
  );
}
