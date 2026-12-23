"use client";

import { useCallback, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ZoomOut } from "lucide-react";
import { useReducedMotion } from "@/components/hooks/useReducedMotion";
import { useScene, type Pace } from "@/components/hooks/useScene";
import { withBase } from "@/lib/site";
import { camera, cities, overview, project } from "./camera";
import type { MapEngine } from "./engine";

/** Label spots for the still pictures (2:1 on wide screens, 4:5 on phones), worked out with the same camera as the live map. */
const spots = (aspect: number) => {
  const { m } = camera(overview(aspect), aspect);
  return cities.map((c) => project(m, c.at[0], c.at[1]).map((v) => `${(v * 100).toFixed(2)}%`));
};
const [WIDE, TALL] = [spots(2), spots(0.8)];

/**
 * The Tulsa metro at night, live: real streets with moving traffic, the Arkansas River, real city limits and the downtown skyline.
 * Pick a city and the camera flies there. Reduced motion, or no WebGL2, gets rendered stills of the same views.
 */
export function NightMap({ active, onSelect, className = "" }: { active: string; onSelect: (slug: string) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLButtonElement | null)[]>([]);
  const pull = useRef<{ x: number; id: number; from: number } | null>(null);
  const nudge = useRef(0);
  const first = useRef(active);
  const still = useReducedMotion();
  const [focus, setFocus] = useState<string | null>(null);

  const load = useCallback(async (el: HTMLCanvasElement) => {
    const mod = await import("./engine");
    if (!mod.mapSupported()) return null;
    return new mod.MapEngine(el, await mod.loadPack(withBase("/map/tulsa.bin.gz")), first.current);
  }, []);
  const step = (e: MapEngine, dt: number): Pace => {
    e.update(dt);
    const at = e.draw();
    cities.forEach((c, i) => {
      const [x, y, w] = at(c.at[0], c.at[1]);
      const tag = labels.current[i];
      if (!tag) return;
      tag.style.left = `${(x * 100).toFixed(2)}%`;
      tag.style.top = `${(y * 100).toFixed(2)}%`;
      tag.style.visibility = w > 0 && x > 0.05 && x < 0.95 && y > 0.04 && y < 0.93 ? "visible" : "hidden";
    });
    return e.moving || pull.current ? "fast" : "slow"; // only traffic is moving: half the frames are plenty
  };
  const { state, engine, wake } = useScene({ box, canvas, load, step, off: still });
  const live = state === "live";

  const go = (slug: string | null) => {
    const lit = slug ?? active;
    if (slug) onSelect(slug);
    setFocus(slug);
    nudge.current = 0;
    engine.current?.go(slug, lit);
    wake.current();
  };

  const down = (ev: PointerEvent<HTMLCanvasElement>) => {
    if (ev.button !== 0) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    pull.current = { x: ev.clientX, id: ev.pointerId, from: nudge.current };
  };
  const move = (ev: PointerEvent<HTMLCanvasElement>) => {
    const e = engine.current;
    if (!e) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const y = (ev.clientY - r.top) / r.height - 0.5;
    if (pull.current) {
      nudge.current = Math.max(-2.2, Math.min(2.2, pull.current.from - ((ev.clientX - pull.current.x) / r.width) * 3.2));
      e.look(nudge.current, ev.pointerType === "mouse" ? -y * 0.6 : 0);
    } else if (ev.pointerType === "mouse") e.look(nudge.current + ((ev.clientX - r.left) / r.width - 0.5) * 0.35, -y * 0.6);
    wake.current();
  };
  const up = () => (pull.current = null);

  return (
    <div className={className}>
      <div ref={box} className="relative isolate aspect-[4/5] overflow-hidden sm:aspect-[2/1]">
        <div className="map-fade absolute inset-0">
          <picture>
            <source media="(max-width: 639px)" srcSet={withBase("/img/map/poster-phone.webp")} />
            <img
              src={withBase("/img/map/poster.webp")}
              alt="Night map of the Tulsa metro: glowing highways, the street grid, the Arkansas River, and the six cities we serve"
              width={1920}
              height={960}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </picture>
          {!live &&
            cities.map((c) => (
              // eslint-disable-next-line @next/next/no-img-element -- rendered still of the live view, fetched on demand
              <img key={c.slug} src={focus === c.slug ? withBase(`/img/map/${c.slug}.webp`) : undefined} alt="" hidden={focus !== c.slug} className="absolute inset-0 h-full w-full object-cover" />
            ))}
          {!still && (
            <canvas
              ref={canvas}
              aria-hidden="true"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onPointerLeave={() => engine.current?.look(nudge.current, 0)}
              className={`absolute inset-0 h-full w-full touch-pan-y transition-opacity duration-700 select-none ${live ? "cursor-grab opacity-100 active:cursor-grabbing" : "pointer-events-none opacity-0"}`}
            />
          )}
        </div>
        {/* the same choices are real buttons under the map, so these stay out of the tab order */}
        {cities.map((c, i) => (
          <button
            key={`${c.slug}-${live ? "live" : "still"}`}
            ref={(el) => {
              labels.current[i] = el;
            }}
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => go(c.slug)}
            style={{ "--x": WIDE[i]![0], "--y": WIDE[i]![1], "--xm": TALL[i]![0], "--ym": TALL[i]![1] } as CSSProperties}
            className={`absolute top-[var(--ym)] left-[var(--xm)] -translate-x-1/2 translate-y-2 rounded-md px-2 py-1 font-display text-[13px] font-semibold whitespace-nowrap transition-colors [text-shadow:0_0_8px_#000,0_1px_3px_#000] sm:top-[var(--y)] sm:left-[var(--x)] sm:text-lg ${
              active === c.slug ? "bg-carbon-900/85 text-plaster ring-1 ring-safety" : "text-plaster hover:text-safety"
            } ${!live && focus ? "invisible" : ""}`}
          >
            {c.name}
          </button>
        ))}
        {focus && (
          <button
            type="button"
            onClick={() => go(null)}
            className="absolute top-3 left-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-carbon-900/75 px-4 text-sm font-semibold text-plaster backdrop-blur transition hover:border-safety hover:text-safety sm:top-5 sm:left-5"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" /> Whole metro
          </button>
        )}
      </div>
      <div className="container-x mt-4 flex flex-col items-center gap-3">
        <div role="group" aria-label="Fly to a city" className="flex flex-wrap justify-center gap-2">
          {cities.map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={active === c.slug}
              onClick={() => go(c.slug)}
              className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition ${
                active === c.slug ? "border-safety bg-safety text-carbon-900" : "border-white/15 bg-white/5 text-plaster hover:border-safety hover:text-safety"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <p className="text-center text-xs text-carbon-400">
          Real streets and city limits. Map data ©{" "}
          <a href="https://www.openstreetmap.org/copyright" className="underline decoration-white/20 underline-offset-2 hover:text-plaster">
            OpenStreetMap contributors
          </a>
          ,{" "}
          <a href="https://overturemaps.org" className="underline decoration-white/20 underline-offset-2 hover:text-plaster">
            Overture Maps Foundation
          </a>
        </p>
      </div>
    </div>
  );
}
