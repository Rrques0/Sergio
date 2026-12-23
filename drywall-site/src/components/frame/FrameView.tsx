"use client";

import { useCallback, useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { useScene, type Pace } from "@/components/hooks/useScene";
import { withBase } from "@/lib/site";
import type { FrameEngine } from "./engine";

const REST = -0.72;
export type Moment = { dt: number; turn: number; held: boolean; late: boolean };

/** The building on its canvas with the dimension labels riding on their lines. The hero and the takeoff each decide what it does over time. */
export function FrameView({
  board = false,
  still,
  stillPhone,
  alt,
  wakeRef,
  onStep,
  className = "",
}: {
  board?: boolean;
  still: string;
  stillPhone?: string;
  alt: string;
  wakeRef?: RefObject<() => void>;
  /** Runs before each frame. `turn` is where the visitor left the building, `late` means its finished picture was already showing. */
  onStep: (e: FrameEngine, now: Moment) => Pace;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const pull = useRef<{ x: number; y: number; turn: number; tilt: number } | null>(null);
  const turn = useRef(REST);

  const load = useCallback(
    async (el: HTMLCanvasElement) => {
      const mod = await import("./engine");
      if (!mod.frameSupported()) return null;
      const e = new mod.FrameEngine(el, board);
      tags.current?.replaceChildren(
        ...e.tags.map((t) => {
          const s = document.createElement("span");
          s.textContent = t.text;
          s.className = "absolute top-0 left-0 text-[10px] font-medium tracking-wide whitespace-nowrap text-[#c9dcf2] sm:text-[13px]";
          return s;
        }),
      );
      return e;
    },
    [board],
  );

  const step = (e: FrameEngine, dt: number, late: boolean): Pace => {
    const pace = onStep(e, { dt, turn: turn.current, held: Boolean(pull.current), late });
    const busy = e.update(dt);
    const at = e.draw();
    const el = canvas.current!;
    const [w, h] = [el.clientWidth, el.clientHeight];
    const show = Math.max(0, Math.min(1, (e.build - 1) * 12));
    e.tags.forEach((t, i) => {
      const s = tags.current?.children[i] as HTMLElement | undefined;
      if (!s) return;
      const [a, b] = [at(t.a, t.group), at(t.b, t.group)];
      const [dx, dy] = [(b[0] - a[0]) * w, (b[1] - a[1]) * h];
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg > 90) deg -= 180;
      else if (deg <= -90) deg += 180;
      if (Math.abs(deg) > 70) deg = -Math.abs(deg); // upright lines read bottom to top
      s.style.opacity = String(Math.hypot(dx, dy) < s.offsetWidth ? 0 : show * (e.pick >= 0 && e.pick !== t.group ? 0 : 0.9));
      s.style.transform = `translate(${(((a[0] + b[0]) / 2) * w).toFixed(1)}px, ${(((a[1] + b[1]) / 2) * h).toFixed(1)}px) translate(-50%, -50%) rotate(${deg.toFixed(1)}deg) translateY(-0.72em)`;
    });
    return busy || pull.current ? "fast" : pace;
  };

  const { state, engine, wake } = useScene({ box, canvas, load, step, dpr: 1.75 });

  const down = (ev: PointerEvent<HTMLCanvasElement>) => {
    if (ev.button !== 0 || !engine.current) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    pull.current = { x: ev.clientX, y: ev.clientY, turn: turn.current, tilt: engine.current.tilt };
  };
  const move = (ev: PointerEvent<HTMLCanvasElement>) => {
    const [p, e] = [pull.current, engine.current];
    if (!p || !e) return;
    const r = ev.currentTarget.getBoundingClientRect();
    turn.current = p.turn - ((ev.clientX - p.x) / r.width) * 3.4;
    if (ev.pointerType === "mouse") e.tilt = Math.max(0.12, Math.min(1.1, p.tilt + ((ev.clientY - p.y) / r.height) * 1.4));
    wake.current();
  };
  const up = () => (pull.current = null);
  useEffect(() => {
    if (wakeRef) wakeRef.current = () => wake.current();
  }, [wakeRef, wake]);

  return (
    <div ref={box} className={`relative ${className}`}>
      <picture>
        {stillPhone && <source media="(max-width: 639px)" srcSet={withBase(stillPhone)} />}
        <img src={withBase(still)} alt={alt} decoding="async" data-wait={state === "wait" || undefined} className={`scene-still absolute inset-0 h-full w-full object-contain transition-opacity duration-700 ${state === "live" ? "opacity-0" : ""}`} />
      </picture>
      <canvas
        ref={canvas}
        aria-hidden="true"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className={`absolute inset-0 h-full w-full touch-pan-y select-none ${state === "live" ? "cursor-grab active:cursor-grabbing" : "pointer-events-none opacity-0"}`}
      />
      <div ref={tags} aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${state === "live" ? "" : "hidden"}`} />
    </div>
  );
}
