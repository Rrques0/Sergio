"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Layers, PaintRoller, Sparkles, Sun } from "lucide-react";
import { finishLevels } from "@/config/company";
import { useInView } from "@/components/hooks/useInView";
import { useReducedMotion } from "@/components/hooks/useReducedMotion";
import { useScene, type Pace } from "@/components/hooks/useScene";
import { withBase } from "@/lib/site";
import type { Finish, WallEngine } from "./engine";

const [LOW, HIGH, START] = [3, 75, 7];

/** Pick a finish level, then sweep a work light across the wall. Same relief data as the exploded wall above it. */
export function RakingLight() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pull = useRef<{ x: number; y: number; angle: number; swing: number } | null>(null);
  const seen = useInView(box, { rootMargin: "-20% 0px", once: true });
  const reduced = useReducedMotion();
  const [touched, setTouched] = useState(false);
  const [level, setLevel] = useState(4);
  const [angle, setAngle] = useState(START);
  const [glossy, setGlossy] = useState(false);
  const [finish, setFinish] = useState<Finish>("painted");
  const current = finishLevels.find((l) => l.level === level)!;

  const rouse = useRef<() => void>(() => {});
  const load = useCallback(async (el: HTMLCanvasElement) => {
    const mod = await import("./engine");
    if (!mod.wallSupported()) return null;
    const e = new mod.WallEngine(el, (n) => withBase(`/img/levels/${n}.webp`), { level: 4, angle: START, glossy: false, finish: "painted" });
    await e.need(4);
    // the rest arrive quietly, nearest levels first
    void (async () => {
      for (const l of [5, 3, 2, 1, 0]) await e.need(l).then(() => rouse.current());
      await e.needPeel().then(() => rouse.current());
    })().catch(() => undefined);
    return e;
  }, []);
  const step = (e: WallEngine, dt: number): Pace => {
    e.look = { level, angle, glossy, finish };
    const more = e.update(dt);
    e.draw();
    return more ? "fast" : "stop";
  };
  const { state, engine, wake } = useScene({ box, canvas, load, step, dpr: 1.75 });
  const live = state === "live";

  useEffect(() => {
    rouse.current = () => wake.current();
    engine.current?.need(level).then(() => wake.current(), () => undefined);
    wake.current();
  }, [level, angle, glossy, finish, live, engine, wake]);

  // one slow sweep on its own, so it is clear the light moves
  useEffect(() => {
    if (!live || !seen || touched || reduced) return;
    let id = 0;
    let t0 = 0;
    const run = (now: number) => {
      t0 ||= now;
      const t = Math.min(1, (now - t0) / 4200);
      setAngle(START + 34 * Math.sin(Math.PI * t) ** 2);
      if (t < 1) id = requestAnimationFrame(run);
    };
    const wait = window.setTimeout(() => (id = requestAnimationFrame(run)), 500);
    return () => {
      window.clearTimeout(wait);
      cancelAnimationFrame(id);
    };
  }, [live, seen, touched, reduced]);

  const choose = useCallback((fn: () => void) => {
    setTouched(true);
    fn();
  }, []);

  const down = (ev: PointerEvent<HTMLCanvasElement>) => {
    if (ev.button !== 0) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    pull.current = { x: ev.clientX, y: ev.clientY, angle, swing: engine.current?.swing ?? 0.42 };
    setTouched(true);
  };
  const move = (ev: PointerEvent<HTMLCanvasElement>) => {
    const p = pull.current;
    const e = engine.current;
    if (!p || !e) return;
    const r = ev.currentTarget.getBoundingClientRect();
    if (ev.pointerType === "mouse") e.swing = Math.max(-0.9, Math.min(0.9, p.swing - ((ev.clientY - p.y) / r.height) * 1.6));
    setAngle(Math.max(LOW, Math.min(HIGH, p.angle + ((ev.clientX - p.x) / r.width) * 75)));
    wake.current();
  };
  const up = () => (pull.current = null);
  const word = angle < 16 ? "Raking light" : angle < 45 ? "Angled light" : "Straight-on light";

  return (
    <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-10">
      <div ref={box} className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-white/10 bg-carbon-800 sm:aspect-[4/3]">
        {/* eslint-disable-next-line @next/next/no-img-element -- still of the live wall */}
        <img src={withBase(`/img/levels/thumb${level}.webp`)} alt={`3D rendering: a Level ${level} wall under raking light`} width={960} height={720} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        <canvas
          ref={canvas}
          aria-hidden="true"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className={`absolute inset-0 h-full w-full touch-pan-y transition-opacity duration-500 select-none ${live ? "cursor-ew-resize opacity-100" : "pointer-events-none opacity-0"}`}
        />
        <div className="pointer-events-none absolute top-4 left-4 rounded-full bg-carbon-900/85 px-3 py-1.5 font-display text-sm font-bold backdrop-blur">
          Level {level} <span className="text-safety">{current.price}</span>
        </div>
        {live && (
          <div className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-carbon-900/85 px-3 py-1.5 text-xs font-semibold text-carbon-200 backdrop-blur">
            {touched ? `${word} · ${finish === "raw" ? "No paint yet" : glossy ? "Glossy paint" : "Flat paint"}` : "Drag to move the light"}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <fieldset>
          <legend className="mb-3 flex items-center gap-2 font-display text-sm font-bold tracking-wider text-carbon-200 uppercase">
            <Layers className="h-4 w-4 text-safety" aria-hidden="true" /> Finish level
          </legend>
          <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="GA-214 finish level">
            {finishLevels.map((l) => (
              <button
                key={l.level}
                type="button"
                role="radio"
                aria-checked={level === l.level}
                onClick={() => choose(() => setLevel(l.level))}
                className={`min-h-12 rounded-xl border font-display text-lg font-black transition ${
                  level === l.level ? "border-safety bg-safety text-carbon-900" : "border-white/12 bg-carbon-800 text-plaster hover:border-white/30"
                }`}
              >
                L{l.level}
              </button>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-white/8 bg-carbon-800 p-5" aria-live="polite">
            <p className="font-display text-lg font-bold">{current.definition}</p>
            <p className="mt-2 text-carbon-200">
              <span className="font-semibold text-plaster">Where it&apos;s used:</span> {current.whereUsed}
            </p>
          </div>
        </fieldset>

        <div className={live ? "" : "opacity-60"}>
          <label htmlFor="light-angle" className="mb-3 flex items-center justify-between gap-2 font-display text-sm font-bold tracking-wider text-carbon-200 uppercase">
            <span className="flex items-center gap-2">
              <Sun className="h-4 w-4 text-safety" aria-hidden="true" /> Light angle
            </span>
            <span className="font-sans text-xs tracking-normal text-carbon-300 normal-case">Raking ← → Straight-on</span>
          </label>
          <input
            id="light-angle"
            type="range"
            min={LOW}
            max={HIGH}
            value={Math.round(angle)}
            disabled={!live}
            onChange={(e) => choose(() => setAngle(Number(e.target.value)))}
            aria-valuetext={`${Math.round(angle)} degrees from the wall, ${word.toLowerCase()}`}
            className="h-3 w-full cursor-pointer accent-[#ff5500]"
          />
          <p className="mt-2 text-sm text-carbon-300">Raking sunlight from a window skims across the wall and exposes every ridge and seam. That is when Level 5 earns its price.</p>
        </div>

        <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 ${live ? "" : "opacity-60"}`}>
          <Choice
            label="Surface"
            icon={<PaintRoller className="h-4 w-4 text-safety" aria-hidden="true" />}
            disabled={!live}
            options={(
              [
                ["Bare", "raw"],
                ["Smooth", "painted"],
                ["Textured", "peel"],
              ] as const
            ).map(([name, f]) => ({ label: name, active: finish === f, onClick: () => choose(() => setFinish(f)) }))}
          />
          <Choice
            label="Paint sheen"
            icon={<Sparkles className="h-4 w-4 text-safety" aria-hidden="true" />}
            disabled={!live || finish === "raw"}
            options={[
              { label: "Flat", active: !glossy, onClick: () => choose(() => setGlossy(false)) },
              { label: "Glossy", active: glossy, onClick: () => choose(() => setGlossy(true)) },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function Choice({ label, icon, options, disabled }: { label: string; icon: ReactNode; options: { label: string; active: boolean; onClick: () => void }[]; disabled: boolean }) {
  return (
    <div role="group" aria-label={label} className={disabled ? "opacity-50" : ""}>
      <p className="mb-2 flex items-center gap-2 font-display text-sm font-bold tracking-wider text-carbon-200 uppercase">
        {icon} {label}
      </p>
      <div className={`grid rounded-xl border border-white/12 bg-carbon-800 p-1 ${options.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
        {options.map((o) => (
          <button
            key={o.label}
            type="button"
            disabled={disabled}
            aria-pressed={o.active}
            onClick={o.onClick}
            className={`min-h-11 rounded-lg px-1 text-[15px] font-semibold transition ${o.active ? "bg-plaster text-carbon-900" : "text-carbon-200 hover:text-plaster"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
