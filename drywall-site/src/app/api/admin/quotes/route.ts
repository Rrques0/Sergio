import { NextResponse } from "next/server";
import { company } from "@/config/company";
import { requireApi } from "@/lib/auth/server";
import { createDepositCheckout } from "@/lib/integrations/stripe";
import { sendSms, smsLink } from "@/lib/integrations/sms";
import { badRequest, zodFieldErrors } from "@/lib/http";
import { calculateQuote, quoteToText } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { sendQuoteSchema } from "@/lib/validation";
import { getPriceSheet } from "@/server/price-sheet";

export const runtime = "nodejs";

/**
 * Saves a quote to a lead. The total is recalculated on the server from the live
 * price sheet, so the saved number can't be tampered with in the browser.
 */
export async function POST(request: Request) {
  const auth = await requireApi(request, "buildQuotes");
  if (!auth.ok) return auth.response;

  const parsed = sendQuoteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid quote.", zodFieldErrors(parsed.error));
  const { leadId, input, createDepositLink, sendText } = parsed.data;

  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });

  const sheet = await getPriceSheet({ activeOnly: true });
  const result = calculateQuote(sheet, input);
  if (result.total <= 0) return badRequest("Add at least one line before saving the quote.");

  let depositLink: string | undefined;
  let depositError: string | undefined;
  if (createDepositLink && result.deposit > 0) {
    const checkout = await createDepositCheckout({
      leadId,
      amount: result.deposit,
      description: `${company.name} — deposit for drywall work (${lead.city})`,
      customerEmail: lead.email,
    });
    if ("url" in checkout) depositLink = checkout.url;
    else depositError = checkout.error;
  }

  const text = quoteToText(result, { companyName: company.name, customerName: lead.name, depositLink });
  const now = new Date();
  await prisma.lead.update({
    where: { id: leadId },
    data: {
      quoteAmount: result.total,
      depositAmount: result.deposit,
      quoteSummary: text,
      depositLink: depositLink ?? lead.depositLink,
      status: lead.status === "NEW" || lead.status === "CALLED" ? "QUOTED" : lead.status,
      calledAt: lead.calledAt ?? now,
      quotedAt: lead.quotedAt ?? now,
    },
  });
  if (lead.status === "WON") {
    await prisma.job.updateMany({ where: { leadId, status: { in: ["SCHEDULED", "IN_PROGRESS"] } }, data: { quotedPrice: result.total } });
  }

  let textResult: { sent: boolean; detail: string } | undefined;
  if (sendText) {
    if (!lead.smsConsent) {
      textResult = { sent: false, detail: "Customer didn't opt in to texts — send it from your phone instead." };
    } else {
      const r = await sendSms(lead.phone, text, "quote");
      textResult = r.sent ? { sent: true, detail: `Sent via ${r.provider}.` } : { sent: false, detail: r.reason };
    }
  }

  return NextResponse.json({ ok: true, total: result.total, deposit: result.deposit, text, depositLink, depositError, textResult, smsLink: smsLink(lead.phone, text) });
}
