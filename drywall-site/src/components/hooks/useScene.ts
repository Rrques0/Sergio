"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useInView } from "./useInView";

type Scene = { resize: (w: number, h: number, dpr: number) => void; dispose: () => void };
/** How soon the scene wants its next frame: every one, every other one, or not until something changes. */
export type Pace = "fast" | "slow" | "stop";

/**
 * Runs a WebGL scene on a canvas. It loads when the visitor gets close, draws only while on screen, and lowers its resolution if the device
 * can't keep up. No WebGL, a failed download or a lost graphics context all end in "still": the picture underneath takes over.
 */
export function useScene<E extends Scene>(opts: {
  box: RefObject<HTMLElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  /** Builds the engine, or returns null when this device can't run it. */
  load: (el: HTMLCanvasElement) => Promise<E | null>;
  /** Moves the scene on and draws it. `late`: it took so long that the finished picture is already showing. */
  step: (e: E, dt: number, late: boolean) => Pace;
  dpr?: number;
  margin?: string;
  off?: boolean;
}) {
  const { box, canvas, dpr = 1.5, margin = "300px", off = false } = opts;
  const engine = useRef<E | null>(null);
  const wake = useRef<() => void>(() => {});
  const calls = useRef(opts);
  const shown = useRef(false);
  const near = useInView(box, { rootMargin: margin, once: true });
  const seen = useInView(box, { rootMargin: "0px" });
  const [state, setState] = useState<"wait" | "late" | "live" | "still">("wait");

  useEffect(() => {
    calls.current = opts;
  });

  useEffect(() => {
    shown.current = seen;
    if (seen) wake.current();
  }, [seen]);

  useEffect(() => {
    if (!near || off) return;
    const el = canvas.current!;
    let gone = false;
    let id = 0;
    let late = false;
    let clean = () => {};
    const patience = window.setTimeout(() => {
      late = true;
      setState((s) => (s === "wait" ? "late" : s));
    }, 2400);
    const start = async () => {
      const e = await calls.current.load(el);
      if (gone) return e?.dispose();
      window.clearTimeout(patience);
      if (!e) return setState("still");
      engine.current = e;
      let scale = Math.min(window.devicePixelRatio || 1, dpr);
      let [last, slow, frames] = [0, 0, 0];
      let pace: Pace = "fast";
      const fit = () => {
        const r = el.getBoundingClientRect();
        if (r.width > 0) e.resize(r.width, r.height, scale);
      };
      const tick = (now: number) => {
        id = shown.current ? requestAnimationFrame(tick) : 0;
        const gap = last ? now - last : 16;
        if (pace === "slow" && last && gap < 24) return;
        last = id ? now : 0;
        pace = calls.current.step(e, Math.min(gap, 200) / 1000, late);
        frames++;
        slow = gap > 45 ? slow + 1 : Math.max(0, slow - 0.5);
        if (frames > 6 && slow > 6 && scale > 0.75) {
          scale = Math.max(0.75, scale * 0.75); // weak graphics chip: fewer pixels rather than stutter
          slow = 0;
          fit();
        }
        if (pace === "stop") {
          cancelAnimationFrame(id);
          id = last = 0;
        }
      };
      wake.current = () => {
        pace = "fast";
        if (!id && !gone) id = requestAnimationFrame(tick);
      };
      fit();
      calls.current.step(e, 0, late);
      const ro = new ResizeObserver(() => {
        fit();
        calls.current.step(e, 0, late);
        wake.current();
      });
      ro.observe(el);
      const lost = (ev: Event) => {
        ev.preventDefault();
        cancelAnimationFrame(id);
        gone = true;
        setState("still");
      };
      el.addEventListener("webglcontextlost", lost);
      clean = () => {
        ro.disconnect();
        el.removeEventListener("webglcontextlost", lost);
        e.dispose();
      };
      setState("live");
      wake.current();
    };
    void start().catch(() => !gone && setState("still"));
    return () => {
      gone = true;
      window.clearTimeout(patience);
      cancelAnimationFrame(id);
      clean();
      engine.current = null;
      wake.current = () => {};
    };
  }, [near, off, dpr, canvas]);

  return { state, engine, wake };
}
