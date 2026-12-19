"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { serviceArea } from "@/config/company";

/** Stylized (not-to-scale) Tulsa metro map with glowing city nodes. Tap or focus a city to see it. */
export function ServiceAreaMap({ initial = "tulsa" }: { initial?: string }) {
  const [active, setActive] = useState(initial);
  const city = serviceArea.find((c) => c.slug === active) ?? serviceArea[0]!;
  const hub = serviceArea.find((c) => c.slug === "tulsa") ?? serviceArea[0]!;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-carbon-950">
        <svg viewBox="0 0 100 92" className="block h-auto w-full" role="img" aria-label="Stylized map of the Tulsa metro service area">
          <defs>
            <radialGradient id="glow">
              <stop offset="0" stopColor="#ff5500" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ff5500" stopOpacity="0" />
            </radialGradient>
            <pattern id="map-grid" width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M5 0H0V5" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="0.2" />
            </pattern>
          </defs>
          <rect width="100" height="92" fill="url(#map-grid)" />
          {/* river */}
          <path d="M0 30 C 18 36, 26 48, 40 56 S 56 70, 62 92" fill="none" stroke="#1d3a57" strokeWidth="2.2" strokeLinecap="round" />
          {/* highways (stylized) */}
          <g stroke="rgba(255,255,255,0.13)" strokeWidth="0.7" fill="none" strokeLinecap="round">
            <path d="M48 0 L48 92" />
            <path d="M0 44 L100 44" />
            <path d="M48 44 L80 66" />
            <path d="M48 44 L70 10" />
            <path d="M48 44 L38 72 L54 86" />
            <path d="M10 38 L48 44" />
          </g>
          {/* radial service lines from Tulsa */}
          <g stroke="#ff5500" strokeOpacity="0.45" strokeWidth="0.35" strokeDasharray="1 1.2">
            {serviceArea
              .filter((c) => c.slug !== hub.slug)
              .map((c) => (
                <line key={c.slug} x1={hub.map.x} y1={hub.map.y} x2={c.map.x} y2={c.map.y} />
              ))}
          </g>
          {serviceArea.map((c) => {
            const on = c.slug === active;
            return (
              <g key={c.slug}>
                <circle cx={c.map.x} cy={c.map.y} r={on ? 9 : 6} fill="url(#glow)" />
                <circle cx={c.map.x} cy={c.map.y} r={on ? 2.2 : 1.5} fill={on ? "#ff5500" : "#fbf9f6"} stroke="#121417" strokeWidth="0.5" />
                <text x={c.map.x} y={c.map.y - 4} textAnchor="middle" fontSize="3.4" fontWeight="700" fill={on ? "#ff5500" : "#c9cdd1"} fontFamily="var(--font-archivo), sans-serif">
                  {c.name}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="absolute bottom-3 left-4 text-xs text-carbon-400">Stylized map — not to scale</p>
      </div>

      <div>
        <ul className="grid grid-cols-2 gap-2" aria-label="Cities we serve">
          {serviceArea.map((c) => (
            <li key={c.slug}>
              <button
                type="button"
                aria-pressed={c.slug === active}
                onClick={() => setActive(c.slug)}
                onMouseEnter={() => setActive(c.slug)}
                onFocus={() => setActive(c.slug)}
                className={`flex min-h-12 w-full items-center gap-2 rounded-xl border px-4 text-left font-semibold transition ${
                  c.slug === active ? "border-safety bg-safety/12 text-plaster" : "border-white/10 bg-carbon-800 text-carbon-200 hover:border-white/25"
                }`}
              >
                <MapPin className={`h-4 w-4 shrink-0 ${c.slug === active ? "text-safety" : "text-carbon-400"}`} aria-hidden="true" />
                {c.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-2xl border border-white/10 bg-carbon-800 p-6" aria-live="polite">
          <h3 className="text-2xl font-black">{city.name}, OK</h3>
          <p className="mt-2 text-carbon-200">{city.intro}</p>
          <Link href={`/service-area/${city.slug}`} className="mt-4 inline-flex items-center gap-2 font-display font-bold text-safety">
            Drywall in {city.name} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
