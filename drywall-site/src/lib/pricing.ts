/**
 * Pure quote math used by the admin quote builder (client) and the quote API (server).
 * Keeping it pure means the number Don sees is exactly the number that gets saved.
 */
import type { PriceCategoryName } from "./price-sheet-defaults";

export type PriceItem = {
  key: string;
  category: PriceCategoryName;
  label: string;
  unit: string;
  amount: number;
};

export type QuoteInput = {
  repairs: { key: string; qty: number }[];
  sqft: number;
  finishLevel: number | null;
  textureKey: string | null;
  textureSqft: number;
  includeTripCharge: boolean;
  /** Flat adjustment in dollars (negative for a discount). */
  adjustment: number;
};

export type QuoteLine = { label: string; detail: string; amount: number };

export type QuoteResult = {
  lines: QuoteLine[];
  subtotal: number;
  minimumCharge: number;
  minimumApplied: boolean;
  total: number;
  depositPercent: number;
  deposit: number;
};

export const roundCents = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

const money = (n: number): string =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });

function setting(items: PriceItem[], key: string, fallback: number): number {
  return items.find((i) => i.category === "SETTING" && i.key === key)?.amount ?? fallback;
}

export function calculateQuote(items: PriceItem[], input: QuoteInput): QuoteResult {
  const lines: QuoteLine[] = [];

  for (const r of input.repairs) {
    const qty = Math.max(0, Math.floor(r.qty));
    if (qty === 0) continue;
    const item = items.find((i) => i.category === "REPAIR_TIER" && i.key === r.key);
    if (!item) continue;
    lines.push({ label: item.label, detail: `${qty} × ${money(item.amount)}`, amount: roundCents(qty * item.amount) });
  }

  const sqft = Math.max(0, input.sqft);
  if (sqft > 0 && input.finishLevel !== null) {
    const base = items.find((i) => i.category === "SQFT_RATE" && i.key === "sqft_hang_finish");
    const mult = items.find((i) => i.category === "FINISH_LEVEL" && i.key === `finish_level_${input.finishLevel}`);
    if (base && mult) {
      const rate = base.amount * mult.amount;
      lines.push({
        label: `Hang & finish — GA-214 Level ${input.finishLevel}`,
        detail: `${sqft.toLocaleString("en-US")} sq ft × ${money(base.amount)} × ${mult.amount}`,
        amount: roundCents(sqft * rate),
      });
    }
  }

  const textureSqft = Math.max(0, input.textureSqft);
  if (input.textureKey && textureSqft > 0) {
    const tex = items.find((i) => i.category === "TEXTURE_ADDON" && i.key === input.textureKey);
    if (tex && tex.amount > 0) {
      lines.push({
        label: `Texture — ${tex.label}`,
        detail: `${textureSqft.toLocaleString("en-US")} sq ft × ${money(tex.amount)}`,
        amount: roundCents(textureSqft * tex.amount),
      });
    }
  }

  if (input.includeTripCharge) {
    const trip = setting(items, "trip_charge", 0);
    if (trip > 0) lines.push({ label: "Trip charge", detail: "Flat", amount: roundCents(trip) });
  }

  if (input.adjustment !== 0) {
    lines.push({
      label: input.adjustment < 0 ? "Discount" : "Adjustment",
      detail: "Flat",
      amount: roundCents(input.adjustment),
    });
  }

  const subtotal = roundCents(lines.reduce((sum, l) => sum + l.amount, 0));
  const minimumCharge = setting(items, "minimum_charge", 0);
  const minimumApplied = subtotal > 0 && subtotal < minimumCharge;
  const total = roundCents(Math.max(0, minimumApplied ? minimumCharge : subtotal));
  const depositPercent = Math.min(100, Math.max(0, setting(items, "deposit_percent", 0)));
  const deposit = roundCents((total * depositPercent) / 100);

  return { lines, subtotal, minimumCharge, minimumApplied, total, depositPercent, deposit };
}

/** Plain-text quote for copy/paste into a text message or email. */
export function quoteToText(result: QuoteResult, opts: { companyName: string; customerName?: string; depositLink?: string }): string {
  const header = opts.customerName ? `Hi ${opts.customerName.split(" ")[0]}, here is your drywall quote from ${opts.companyName}:` : `Drywall quote from ${opts.companyName}:`;
  const body = result.lines.map((l) => `• ${l.label}: ${money(l.amount)}`).join("\n");
  const min = result.minimumApplied ? `\n(Minimum job charge of ${money(result.minimumCharge)} applies.)` : "";
  const deposit = result.deposit > 0 ? `\nDeposit to schedule (${result.depositPercent}%): ${money(result.deposit)}` : "";
  const link = opts.depositLink ? `\nPay deposit: ${opts.depositLink}` : "";
  return `${header}\n${body}${min}\nTotal: ${money(result.total)}${deposit}${link}\nReply here or call us with any questions.`;
}

/** Gross profit per labor hour — Don's #1 KPI. GP excludes labor (it is what each labor hour earns). */
export function grossProfitPerLaborHour(job: { quotedPrice: number; materialCost: number; dumpFees: number; laborHours: number }): {
  grossProfit: number;
  perLaborHour: number | null;
} {
  const grossProfit = roundCents(job.quotedPrice - job.materialCost - job.dumpFees);
  const perLaborHour = job.laborHours > 0 ? roundCents(grossProfit / job.laborHours) : null;
  return { grossProfit, perLaborHour };
}
