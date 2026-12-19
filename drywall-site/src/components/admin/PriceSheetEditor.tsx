"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { adminFetch } from "./api";

type Row = { id: string; key: string; category: string; label: string; unit: string; amount: number; description: string | null; active: boolean };

const CATEGORY_LABEL: Record<string, string> = {
  REPAIR_TIER: "Repair tiers (flat, each)",
  SQFT_RATE: "Square-foot base rate",
  FINISH_LEVEL: "GA-214 finish-level multipliers",
  TEXTURE_ADDON: "Texture add-ons (per sq ft)",
  SETTING: "Settings",
};

export function PriceSheetEditor({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [items, setItems] = useState(rows);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const categories = [...new Set(items.map((r) => r.category))];

  function update(id: string, patch: Partial<Row>) {
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async function save() {
    setBusy(true);
    setMsg(undefined);
    try {
      await adminFetch("/api/admin/price-sheet", "PUT", { items: items.map((i) => ({ id: i.id, amount: i.amount, active: i.active })) });
      setMsg({ ok: true, text: "Price sheet saved. New quotes use these numbers." });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Couldn't save." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {categories.map((cat) => (
        <section key={cat} className="card-dark overflow-hidden">
          <h2 className="border-b border-white/8 bg-carbon-700 px-5 py-3 font-display font-bold">{CATEGORY_LABEL[cat] ?? cat}</h2>
          <ul className="divide-y divide-white/8">
            {items
              .filter((r) => r.category === cat)
              .map((r) => (
                <li key={r.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_10rem_6rem] sm:items-center">
                  <div>
                    <p className="font-semibold">{r.label}</p>
                    {r.description && <p className="text-sm text-carbon-400">{r.description}</p>}
                  </div>
                  <label className="flex items-center gap-2">
                    <span className="sr-only">{r.label} amount</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="field min-h-10 py-2"
                      value={Number.isFinite(r.amount) ? r.amount : 0}
                      onChange={(e) => update(r.id, { amount: Number(e.target.value) })}
                    />
                    <span className="shrink-0 text-xs text-carbon-400">{r.unit}</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-carbon-200">
                    <input type="checkbox" className="h-5 w-5 accent-[#ff5500]" checked={r.active} onChange={(e) => update(r.id, { active: e.target.checked })} />
                    Active
                  </label>
                </li>
              ))}
          </ul>
        </section>
      ))}
      <div className="flex items-center gap-4">
        <button type="button" className="btn-quote" onClick={save} disabled={busy}>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />} Save price sheet
        </button>
        {msg && <span className={msg.ok ? "text-emerald-300" : "text-red-300"}>{msg.text}</span>}
      </div>
    </div>
  );
}
