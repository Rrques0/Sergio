"use client";

import { useMemo, useState } from "react";
import { Calculator, Check, Copy, Loader2, MessageSquare, Minus, Plus, Save } from "lucide-react";
import { calculateQuote, quoteToText, type PriceItem, type QuoteInput } from "@/lib/pricing";
import { usd } from "@/lib/format";
import { adminFetch } from "./api";

type LeadOption = { id: string; name: string; city: string; status: string; service: string };

type SaveResult = {
  total: number;
  deposit: number;
  text: string;
  depositLink?: string;
  depositError?: string;
  textResult?: { sent: boolean; detail: string };
  smsLink: string;
};

export function QuoteBuilder({
  items,
  leads,
  initialLeadId,
  companyName,
  stripeEnabled,
  smsEnabled,
}: {
  items: PriceItem[];
  leads: LeadOption[];
  initialLeadId?: string;
  companyName: string;
  stripeEnabled: boolean;
  smsEnabled: boolean;
}) {
  const repairsList = items.filter((i) => i.category === "REPAIR_TIER");
  const textures = items.filter((i) => i.category === "TEXTURE_ADDON");
  const levels = items.filter((i) => i.category === "FINISH_LEVEL");

  const [leadId, setLeadId] = useState(initialLeadId ?? "");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [sqft, setSqft] = useState(0);
  const [finishLevel, setFinishLevel] = useState<number | null>(4);
  const [textureKey, setTextureKey] = useState<string | null>(null);
  const [textureSqft, setTextureSqft] = useState(0);
  const [textureMatchesSqft, setTextureMatchesSqft] = useState(true);
  const [includeTripCharge, setIncludeTripCharge] = useState(false);
  const [adjustment, setAdjustment] = useState(0);
  const [createDepositLink, setCreateDepositLink] = useState(false);
  const [sendText, setSendText] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState<SaveResult>();

  const lead = leads.find((l) => l.id === leadId);
  const input: QuoteInput = useMemo(
    () => ({
      repairs: Object.entries(qty).map(([key, q]) => ({ key, qty: q })),
      sqft,
      finishLevel: sqft > 0 ? finishLevel : null,
      textureKey,
      textureSqft: textureMatchesSqft ? sqft : textureSqft,
      includeTripCharge,
      adjustment,
    }),
    [qty, sqft, finishLevel, textureKey, textureSqft, textureMatchesSqft, includeTripCharge, adjustment],
  );
  const result = useMemo(() => calculateQuote(items, input), [items, input]);
  const text = useMemo(() => quoteToText(result, { companyName, customerName: lead?.name }), [result, companyName, lead?.name]);

  async function copy() {
    await navigator.clipboard.writeText(saved?.text ?? text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function save() {
    if (!leadId) return setError("Pick the lead this quote is for.");
    setBusy(true);
    setError(undefined);
    setSaved(undefined);
    try {
      const r = await adminFetch<SaveResult>("/api/admin/quotes", "POST", { leadId, input, createDepositLink, sendText });
      setSaved(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the quote.");
    } finally {
      setBusy(false);
    }
  }

  const num = (v: string) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
      <div className="space-y-6">
        <section className="card-dark p-5">
          <label htmlFor="lead" className="field-label">
            Quote for lead
          </label>
          <select id="lead" className="field" value={leadId} onChange={(e) => setLeadId(e.target.value)}>
            <option value="">— Choose a lead (or just price it out) —</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} · {l.city} · {l.service} · {l.status}
              </option>
            ))}
          </select>
        </section>

        <section className="card-dark p-5">
          <h2 className="mb-4 font-display text-lg font-bold">Repair tiers</h2>
          <ul className="divide-y divide-white/8">
            {repairsList.map((r) => {
              const q = qty[r.key] ?? 0;
              return (
                <li key={r.key} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="font-semibold">{r.label}</p>
                    <p className="text-sm text-carbon-300">
                      {usd(r.amount, 2)} {r.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" aria-label={`Fewer ${r.label}`} className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12" onClick={() => setQty({ ...qty, [r.key]: Math.max(0, q - 1) })}>
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-display text-lg font-bold" aria-live="polite">
                      {q}
                    </span>
                    <button type="button" aria-label={`More ${r.label}`} className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12" onClick={() => setQty({ ...qty, [r.key]: q + 1 })}>
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card-dark space-y-4 p-5">
          <h2 className="font-display text-lg font-bold">Hang & finish by square foot</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sqft" className="field-label">
                Board sq ft
              </label>
              <input id="sqft" type="number" min={0} inputMode="decimal" className="field" value={sqft || ""} onChange={(e) => setSqft(num(e.target.value))} />
            </div>
            <div>
              <span className="field-label">GA-214 finish level</span>
              <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Finish level">
                {levels.map((l) => {
                  const n = Number(l.key.replace("finish_level_", ""));
                  return (
                    <button
                      key={l.key}
                      type="button"
                      role="radio"
                      aria-checked={finishLevel === n}
                      title={`${l.label} (× ${l.amount})`}
                      onClick={() => setFinishLevel(n)}
                      className={`min-h-12 rounded-lg border font-display font-black ${finishLevel === n ? "border-safety bg-safety text-carbon-900" : "border-white/12 bg-carbon-900"}`}
                    >
                      L{n}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="card-dark space-y-4 p-5">
          <h2 className="font-display text-lg font-bold">Texture add-on</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={textureKey === null} onClick={() => setTextureKey(null)} className={`min-h-11 rounded-lg border px-4 font-semibold ${textureKey === null ? "border-safety bg-safety text-carbon-900" : "border-white/12"}`}>
              None
            </button>
            {textures.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={textureKey === t.key}
                onClick={() => setTextureKey(t.key)}
                className={`min-h-11 rounded-lg border px-4 font-semibold ${textureKey === t.key ? "border-safety bg-safety text-carbon-900" : "border-white/12"}`}
              >
                {t.label} <span className="text-xs opacity-75">{usd(t.amount, 2)}/sf</span>
              </button>
            ))}
          </div>
          {textureKey && (
            <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
              <label className="flex items-center gap-3 text-sm text-carbon-200">
                <input type="checkbox" className="h-5 w-5 accent-[#ff5500]" checked={textureMatchesSqft} onChange={(e) => setTextureMatchesSqft(e.target.checked)} />
                Same sq ft as board
              </label>
              {!textureMatchesSqft && (
                <div>
                  <label htmlFor="textureSqft" className="field-label">
                    Texture sq ft
                  </label>
                  <input id="textureSqft" type="number" min={0} className="field" value={textureSqft || ""} onChange={(e) => setTextureSqft(num(e.target.value))} />
                </div>
              )}
            </div>
          )}
        </section>

        <section className="card-dark grid gap-4 p-5 sm:grid-cols-2">
          <label className="flex items-center gap-3 text-carbon-200">
            <input type="checkbox" className="h-5 w-5 accent-[#ff5500]" checked={includeTripCharge} onChange={(e) => setIncludeTripCharge(e.target.checked)} />
            Add trip charge
          </label>
          <div>
            <label htmlFor="adjustment" className="field-label">
              Adjustment / discount ($, negative for discount)
            </label>
            <input id="adjustment" type="number" className="field" value={adjustment || ""} onChange={(e) => setAdjustment(num(e.target.value))} />
          </div>
        </section>
      </div>

      <aside className="xl:sticky xl:top-6 xl:self-start">
        <div className="card-dark overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/8 bg-carbon-700 px-5 py-4">
            <Calculator className="h-5 w-5 text-safety" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold">Quote</h2>
          </div>
          <div className="p-5">
            {result.lines.length === 0 ? (
              <p className="text-carbon-300">Add repairs or square footage to build the quote.</p>
            ) : (
              <ul className="space-y-2">
                {result.lines.map((l, i) => (
                  <li key={i} className="flex justify-between gap-4 text-[15px]">
                    <span>
                      {l.label}
                      <span className="block text-xs text-carbon-400">{l.detail}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{usd(l.amount, 2)}</span>
                  </li>
                ))}
              </ul>
            )}
            <dl className="mt-5 space-y-2 border-t border-white/8 pt-4">
              {result.minimumApplied && (
                <div className="flex justify-between text-sm text-amber-300">
                  <dt>Minimum job charge applied</dt>
                  <dd>{usd(result.minimumCharge, 2)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between">
                <dt className="font-display text-lg font-bold">Total</dt>
                <dd className="font-display text-3xl font-black text-safety tabular-nums">{usd(result.total, 2)}</dd>
              </div>
              <div className="flex justify-between text-carbon-200">
                <dt>Deposit ({result.depositPercent}%)</dt>
                <dd className="font-semibold tabular-nums">{usd(result.deposit, 2)}</dd>
              </div>
            </dl>

            <details className="mt-5 rounded-xl border border-white/8 bg-carbon-900 p-4">
              <summary className="cursor-pointer text-sm font-semibold text-carbon-200">Text preview</summary>
              <pre className="mt-3 font-sans text-sm whitespace-pre-wrap text-carbon-200">{saved?.text ?? text}</pre>
            </details>

            <div className="mt-5 space-y-2 text-sm">
              <label className={`flex items-center gap-3 ${stripeEnabled ? "text-carbon-200" : "text-carbon-500"}`}>
                <input type="checkbox" className="h-5 w-5 accent-[#ff5500]" disabled={!stripeEnabled} checked={createDepositLink} onChange={(e) => setCreateDepositLink(e.target.checked)} />
                Include Stripe deposit link {!stripeEnabled && "(set STRIPE_SECRET_KEY)"}
              </label>
              <label className={`flex items-center gap-3 ${smsEnabled ? "text-carbon-200" : "text-carbon-500"}`}>
                <input type="checkbox" className="h-5 w-5 accent-[#ff5500]" disabled={!smsEnabled} checked={sendText} onChange={(e) => setSendText(e.target.checked)} />
                Text it to the customer automatically {!smsEnabled && "(no text provider configured)"}
              </label>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" className="btn-call min-h-12 text-[15px]" onClick={copy} disabled={result.total <= 0}>
                {copied ? <Check className="h-5 w-5 text-emerald-300" /> : <Copy className="h-5 w-5" />} {copied ? "Copied" : "Copy"}
              </button>
              <button type="button" className="btn-quote min-h-12 text-[15px]" onClick={save} disabled={busy || result.total <= 0}>
                {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />} Save & Send
              </button>
            </div>
            {error && (
              <p role="alert" className="field-error">
                {error}
              </p>
            )}
            {saved && (
              <div className="mt-4 space-y-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm" role="status">
                <p className="font-semibold text-emerald-200">Saved to the lead. Status set to Quoted.</p>
                {saved.depositLink && (
                  <p>
                    Deposit link:{" "}
                    <a href={saved.depositLink} className="break-all text-safety underline" target="_blank" rel="noreferrer">
                      {saved.depositLink}
                    </a>
                  </p>
                )}
                {saved.depositError && <p className="text-amber-200">Deposit link failed: {saved.depositError}</p>}
                {saved.textResult && <p className={saved.textResult.sent ? "text-emerald-200" : "text-amber-200"}>{saved.textResult.detail}</p>}
                {!saved.textResult?.sent && (
                  <a href={saved.smsLink} className="btn-call mt-1 min-h-11 w-full text-[15px]">
                    <MessageSquare className="h-5 w-5 text-safety" /> Open in Messages
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
