import "server-only";
import { env } from "@/lib/env";

/**
 * Optional Stripe deposit link (Checkout Session) via the REST API — no SDK needed.
 * Enabled only when STRIPE_SECRET_KEY is set. Payments show up in the Stripe dashboard,
 * tagged with the lead id in metadata.
 */
export function stripeConfigured(): boolean {
  return Boolean(env().STRIPE_SECRET_KEY);
}

export async function createDepositCheckout(opts: {
  leadId: string;
  amount: number;
  description: string;
  customerEmail?: string | null;
}): Promise<{ url: string } | { error: string }> {
  const e = env();
  if (!e.STRIPE_SECRET_KEY) return { error: "Stripe is not configured." };
  const cents = Math.round(opts.amount * 100);
  if (cents < 50) return { error: "Deposit is too small for card payment." };

  const site = e.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const params = new URLSearchParams({
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(cents),
    "line_items[0][price_data][product_data][name]": opts.description.slice(0, 200),
    success_url: `${site}/quote/confirmed?deposit=paid`,
    cancel_url: `${site}/quote`,
    "metadata[leadId]": opts.leadId,
    "payment_intent_data[metadata][leadId]": opts.leadId,
  });
  if (opts.customerEmail) params.set("customer_email", opts.customerEmail);

  try {
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${e.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json()) as { url?: string; error?: { message?: string } };
    if (!res.ok || !data.url) return { error: data.error?.message ?? `Stripe responded ${res.status}` };
    return { url: data.url };
  } catch {
    return { error: "Stripe is unreachable right now." };
  }
}
