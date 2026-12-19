"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { serviceArea } from "@/config/company";

/**
 * Glowing Tulsa-metro road map (stylized, not to scale): Arkansas River,
 * highway network, a procedural street grid that brightens near each city,
 * and clickable city nodes. The selected city's block renders below, with an
 * optional illustration slot (the 3D house).
 */

const VW = 160;
const VH = 80;
const pos = (c: { map: { x: number; y: number } }) => ({ x: 10 + c.map.x * 1.4, y: 4 + c.map.y * 0.8 });

const HIGHWAYS = [
  "M0 52 C 30 46, 55 42, 77 39 S 125 28, 160 18",
  "M75 0 C 77 18, 76 30, 77 39 S 80 62, 84 80",
  "M0 34 C 15 35, 25 36, 35 36 S 62 38, 77 39",
  "M100 0 C 99 20, 98 40, 99 80",
  "M77 39 C 88 42, 100 47, 111 52 S 135 60, 160 64",
  "M46 72 C 60 74, 75 75, 88 70 S 108 60, 116 50 S 122 30, 112 16",
  "M70 34 C 74 29, 82 29, 86 35 S 84 46, 77 46 S 67 41, 70 34",
  "M60 80 C 62 70, 63 63, 63 58 S 70 46, 77 39",
  "M86 66 C 87 72, 88 76, 88 80",
  "M77 39 C 86 32, 95 24, 102 17 S 112 6, 118 0",
  "M35 36 C 33 48, 46 58, 63 58",
  "M111 52 C 112 62, 115 70, 118 80",
];

const RIVER = "M0 26 C 20 29, 32 33, 45 41 S 62 50, 66 56 S 74 70, 84 74 S 112 79, 160 82";

/** Deterministic street grid so server and client markup match. */
function streets(): { d: string; o: number }[] {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const cities = serviceArea.map(pos);
  const near = (x: number, y: number) => Math.min(...cities.map((c) => Math.hypot((x - c.x) / 1.2, y - c.y)));
  const out: { d: string; o: number }[] = [];
  for (let x = 2; x < VW; x += 3.2) {
    for (let y = 0; y < VH; y += 6) {
      const n = near(x, y + 3);
      if (n > 26 || rnd() < 0.25) continue;
      const len = 3 + rnd() * 6;
      const bend = (rnd() - 0.5) * 1.2;
      out.push({ d: `M${x.toFixed(1)} ${y.toFixed(1)} q ${bend.toFixed(2)} ${(len / 2).toFixed(1)} 0 ${len.toFixed(1)}`, o: Math.max(0.08, 0.55 - n / 40) });
    }
  }
  for (let y = 2; y < VH; y += 3.2) {
    for (let x = 0; x < VW; x += 7) {
      const n = near(x + 3, y);
      if (n > 26 || rnd() < 0.3) continue;
      const len = 3 + rnd() * 7;
      const bend = (rnd() - 0.5) * 1.2;
      out.push({ d: `M${x.toFixed(1)} ${y.toFixed(1)} q ${(len / 2).toFixed(1)} ${bend.toFixed(2)} ${len.toFixed(1)} 0`, o: Math.max(0.08, 0.5 - n / 42) });
    }
  }
  return out;
}

const STREETS = streets();

export function MetroMap({ active, onSelect, className = "" }: { active: string; onSelect: (slug: string) => void; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/8 bg-[#0d0f12] ${className}`}>
      <svg viewBox={`0 0 ${VW} ${VH}`} className="block h-auto w-full" role="img" aria-label="Stylized map of the Tulsa metro service area with highways and the Arkansas River">
        <defs>
          <filter id="road-glow" x="-5%" y="-5%" width="110%" height="110%">
            <feGaussianBlur stdDeviation="0.9" />
          </filter>
          <radialGradient id="city-glow">
            <stop offset="0" stopColor="#ffb27a" stopOpacity="0.95" />
            <stop offset="0.25" stopColor="#ff6a1a" stopOpacity="0.6" />
            <stop offset="1" stopColor="#ff5500" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={RIVER} fill="none" stroke="#1b5560" strokeWidth="2.6" strokeLinecap="round" opacity="0.9" />
        <path d={RIVER} fill="none" stroke="#2c8a96" strokeWidth="0.6" strokeLinecap="round" opacity="0.6" />
        <g fill="none" stroke="#ff6a1a" strokeWidth="0.18" strokeLinecap="round">
          {STREETS.map((s, i) => (
            <path key={i} d={s.d} strokeOpacity={s.o} />
          ))}
        </g>
        <g fill="none" stroke="#ff5500" strokeWidth="1.6" strokeOpacity="0.55" filter="url(#road-glow)" strokeLinecap="round">
          {HIGHWAYS.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <g fill="none" stroke="#ffa060" strokeWidth="0.45" strokeLinecap="round">
          {HIGHWAYS.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        {serviceArea.map((c) => {
          const p = pos(c);
          const on = c.slug === active;
          return <circle key={c.slug} cx={p.x} cy={p.y} r={on ? 9 : 5.5} fill="url(#city-glow)" className="transition-all duration-500" />;
        })}
      </svg>
      {serviceArea.map((c) => {
        const p = pos(c);
        const on = c.slug === active;
        return (
          <button
            key={c.slug}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(c.slug)}
            onFocus={() => onSelect(c.slug)}
            className={`absolute -translate-x-1/2 translate-y-2 rounded-md px-1.5 py-0.5 font-display text-[11px] font-semibold whitespace-nowrap transition sm:text-sm ${
              on ? "bg-safety text-carbon-900" : "text-plaster [text-shadow:0_1px_6px_#000] hover:text-safety"
            }`}
            style={{ left: `${(p.x / VW) * 100}%`, top: `${(p.y / VH) * 100}%` }}
          >
            {c.name}
          </button>
        );
      })}
      <p className="absolute right-3 bottom-2 text-[11px] text-carbon-400">Stylized map — not to scale</p>
    </div>
  );
}

export function ServiceAreaMap({ initial = "broken-arrow", illustration }: { initial?: string; illustration?: ReactNode }) {
  const [active, setActive] = useState(initial);
  const city = serviceArea.find((c) => c.slug === active) ?? serviceArea[0]!;
  return (
    <div>
      <MetroMap active={active} onSelect={setActive} />
      <div className="mt-10 grid items-center gap-8 lg:grid-cols-[1fr_1fr]" aria-live="polite">
        <div>
          <h2 className="text-2xl font-bold sm:text-3xl">{city.name} Drywall Services</h2>
          <p className="mt-3 max-w-xl text-lg leading-relaxed text-carbon-200">{city.intro}</p>
          <Link href={`/service-area/${city.slug}`} className="btn-quote mt-6">
            Drywall in {city.name} <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
        {illustration}
      </div>
    </div>
  );
}
