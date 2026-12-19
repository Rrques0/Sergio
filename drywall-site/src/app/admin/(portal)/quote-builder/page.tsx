import type { Metadata } from "next";
import { company } from "@/config/company";
import { QuoteBuilder } from "@/components/admin/QuoteBuilder";
import { PageTitle } from "@/components/admin/ui";
import { requirePage } from "@/lib/auth/server";
import { smsConfigured } from "@/lib/integrations/sms";
import { stripeConfigured } from "@/lib/integrations/stripe";
import { leadStatusLabel, serviceTypeLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getPriceSheet } from "@/server/price-sheet";

export const metadata: Metadata = { title: "Quote Builder" };

export default async function QuoteBuilderPage({ searchParams }: { searchParams: Promise<{ leadId?: string }> }) {
  await requirePage("buildQuotes");
  const { leadId } = await searchParams;

  const [sheet, leads] = await Promise.all([
    getPriceSheet({ activeOnly: true }),
    prisma.lead.findMany({
      where: { OR: [{ status: { in: ["NEW", "CALLED", "QUOTED", "WON"] } }, ...(leadId ? [{ id: leadId }] : [])] },
      orderBy: { createdAt: "desc" },
      take: 150,
      select: { id: true, name: true, city: true, status: true, service: true },
    }),
  ]);

  return (
    <>
      <PageTitle title="Price-Sheet Quote Builder" subtitle="Pick repair tiers or square footage, a GA-214 finish level, and texture. Rates come from the price sheet." />
      <QuoteBuilder
        items={sheet.map(({ key, category, label, unit, amount }) => ({ key, category, label, unit, amount }))}
        leads={leads.map((l) => ({ id: l.id, name: l.name, city: l.city, status: leadStatusLabel[l.status], service: serviceTypeLabel[l.service] }))}
        initialLeadId={leads.some((l) => l.id === leadId) ? leadId : undefined}
        companyName={company.name}
        stripeEnabled={stripeConfigured()}
        smsEnabled={smsConfigured()}
      />
    </>
  );
}
