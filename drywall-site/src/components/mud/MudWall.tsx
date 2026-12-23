"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowRight, Hand, RotateCcw, Sparkles } from "lucide-react";
import { useInView } from "@/components/hooks/useInView";
import { useReducedMotion } from "@/components/hooks/useReducedMotion";
import { useScene, type Pace } from "@/components/hooks/useScene";
import { withBase } from "@/lib/site";
import type { MudEngine } from "./engine";

const picture = (name: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => no(new Error(name));
    img.src = withBase(`/img/mud/${name}.webp`);
  });

/** Lets the page finish its own work first. */
const idle = () =>
  new Promise<void>((ok) => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => ok(), { timeout: 1800 });
    else window.setTimeout(ok, 600);
  });

/**
 * Drywall-repair hero: a gloved hand pulling mud over a seam.
 * The rendered still shows first. Once the page is idle the same scene comes alive: drag the knife and mud the wall yourself.
 * Reduced motion, or a device without the needed graphics support, keeps the still.
 */
export function MudWall({ className = "", quoteHref }: { className?: string; quoteHref: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  const seen = useInView(box, { rootMargin: "0px" });
  const [touched, setTouched] = useState(false);
  const [covered, setCovered] = useState(0);
  const [helping, setHelping] = useState(false);
  const done = covered >= 95;

  const load = useCallback(async (el: HTMLCanvasElement) => {
    await idle();
    const mod = await import("./engine");
    if (!mod.mudSupported()) return null;
    const [wall, height, hand, sleeve] = await Promise.all(["wall", "height", "hand", "sleeve"].map(picture));
    return new mod.MudEngine(el, { wall: wall!, height: height!, hand: hand!, sleeve: sleeve! });
  }, []);
  const step = (e: MudEngine, dt: number): Pace => {
    const more = e.update(Math.min(dt, 0.05));
    e.draw();
    setCovered(Math.min(100, Math.round((e.covered / 0.97) * 100)));
    setHelping(e.busy);
    return more ? "fast" : "stop";
  };
  const { state, engine, wake } = useScene({ box, canvas, load, step, off: still, margin: "200px" });
  const live = state === "live";

  // one pull on its own, so people see the wall is alive
  useEffect(() => {
    if (!live || touched || !seen) return;
    const t = window.setTimeout(() => {
      engine.current?.play(false);
      wake.current();
    }, 1300);
    return () => window.clearTimeout(t);
  }, [live, touched, seen, engine, wake]);

  const act = useCallback(
    (fn: (e: MudEngine) => void) => {
      const e = engine.current;
      if (!e) return;
      setTouched(true);
      fn(e);
      wake.current();
    },
    [engine, wake],
  );

  const press = (ev: PointerEvent<HTMLCanvasElement>) => {
    if (ev.button !== 0) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    act((e) => e.press(ev.clientX, ev.clientY, ev.pointerType !== "mouse"));
  };
  const move = (ev: PointerEvent<HTMLCanvasElement>) => {
    const e = engine.current;
    if (!e) return;
    if (ev.buttons & 1) e.drag(ev.clientX, ev.clientY);
    else if (ev.pointerType === "mouse" && touched) e.hover(ev.clientX, ev.clientY);
    else return;
    wake.current();
  };
  const lift = () => {
    engine.current?.release();
    wake.current();
  };

  return (
    <div ref={box} className={`group/mud relative isolate overflow-hidden ${className}`}>
      <picture>
        <source media="(max-width: 639px)" srcSet={withBase("/img/mud/poster-phone.webp")} />
        <img
          src={withBase("/img/mud/poster.webp")}
          alt="3D rendering of a gloved hand pulling joint compound over a taped drywall seam with a 6-inch knife"
          width={1920}
          height={840}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </picture>
      {!still && (
        <canvas
          ref={canvas}
          aria-hidden="true"
          onPointerDown={press}
          onPointerMove={move}
          onPointerUp={lift}
          onPointerCancel={lift}
          onPointerLeave={() => engine.current?.leave()}
          className={`absolute inset-0 h-full w-full touch-pan-y transition-opacity duration-700 select-none ${live ? "cursor-grab opacity-100 active:cursor-grabbing" : "pointer-events-none opacity-0"}`}
        />
      )}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-carbon-900/45 to-transparent pt-12 pb-3 transition-opacity duration-500 sm:pb-5 ${live ? "opacity-100" : "opacity-0"}`}
      >
        <div className="container-x flex flex-wrap items-center gap-2 sm:gap-3">
          {done ? (
            <>
              <p className="pointer-events-auto rounded-xl bg-carbon-900/85 px-4 py-2.5 text-[15px] leading-snug font-semibold text-plaster backdrop-blur sm:text-base" role="status">
                That&apos;s coat one. We put on three, then sand it flat.
              </p>
              <Link href={quoteHref} className="btn-quote pointer-events-auto !min-h-11 !px-4 !py-2 text-sm">
                Get a Repair Quote <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <p className="flex min-h-11 items-center gap-2 rounded-xl bg-carbon-900/85 px-3 text-[13px] font-semibold text-plaster backdrop-blur sm:gap-3 sm:px-4 sm:text-[15px]">
              {touched ? (
                <>
                  <span className="relative h-1.5 w-12 overflow-hidden rounded-full bg-white/15 sm:w-28">
                    <span className="absolute inset-y-0 left-0 rounded-full bg-safety transition-[width] duration-200" style={{ width: `${covered}%` }} />
                  </span>
                  <span className="tabular-nums">
                    <span className="max-sm:sr-only">Seam covered </span>
                    {covered}%
                  </span>
                </>
              ) : (
                <>
                  <Hand className="h-5 w-5 text-safety" aria-hidden="true" /> Drag to spread the mud
                </>
              )}
            </p>
          )}
          {!done && (
            <button
              type="button"
              disabled={!live || (helping && touched)}
              onClick={() => act((e) => e.play(true))}
              className="pointer-events-auto inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/20 bg-carbon-900/70 px-3 text-[13px] sm:gap-2 sm:px-4 sm:text-sm font-semibold text-plaster backdrop-blur transition hover:border-safety hover:text-safety disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Finish it for me
            </button>
          )}
          {touched && (
            <button
              type="button"
              disabled={!live}
              onClick={() => act((e) => e.clear())}
              className="pointer-events-auto inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/20 bg-carbon-900/70 px-3 text-[13px] sm:gap-2 sm:px-4 sm:text-sm font-semibold text-plaster backdrop-blur transition hover:border-safety hover:text-safety"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start over
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
