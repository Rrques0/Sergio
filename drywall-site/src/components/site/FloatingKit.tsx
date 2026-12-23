"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useInView } from "@/components/hooks/useInView";
import { useReducedMotion } from "@/components/hooks/useReducedMotion";
import { withBase } from "@/lib/site";

/** Rendered by pipeline/crew.py. x, y: middle of the piece in % of the box. w: width in %. depth: how far it follows the pointer, in pixels. */
const PIECES = [
  { name: "knife-b", x: 19, y: 19, w: 27, depth: 14, sec: 7.2, turn: 2.5, wh: [587, 599] },
  { name: "knife-a", x: 81, y: 19, w: 28, depth: 20, sec: 8.1, turn: -3, wh: [575, 598] },
  { name: "lift", x: 50, y: 45, w: 45, depth: 8, sec: 9.4, turn: 0.8, wh: [678, 1002] },
  { name: "tape", x: 82, y: 52, w: 17, depth: 24, sec: 6.4, turn: -5, wh: [548, 367] },
  { name: "boot", x: 25, y: 67, w: 39, depth: 30, sec: 8.8, turn: 1.6, wh: [628, 732] },
  { name: "knife-c", x: 76, y: 83, w: 37, depth: 34, sec: 7.6, turn: 2.4, wh: [666, 540] },
] as const;

/** Careers hero: the crew's kit hanging in the air over a work-light glow. Each piece drifts on its own and leans away from the pointer. */
export function FloatingKit({ className = "" }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const sparks = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  const seen = useInView(box, { rootMargin: "0px" });
  const run = seen && !still;

  // the whole kit leans with the pointer
  useEffect(() => {
    const el = box.current;
    if (!el || !run) return;
    const at = { x: 0, y: 0, tx: 0, ty: 0 };
    let id = 0;
    const tick = () => {
      at.x += (at.tx - at.x) * 0.08;
      at.y += (at.ty - at.y) * 0.08;
      el.style.setProperty("--px", at.x.toFixed(3));
      el.style.setProperty("--py", at.y.toFixed(3));
      id = Math.abs(at.tx - at.x) + Math.abs(at.ty - at.y) > 0.002 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      at.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      at.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      if (!id) id = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(id);
    };
  }, [run]);

  // sanding dust catching the light
  useEffect(() => {
    const canvas = sparks.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g || !run) return;
    const dpr = Math.min(window.devicePixelRatio, 1.5);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.scale(dpr, dpr);
    const dust = Array.from({ length: 46 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.5 + Math.random() * 1.5, v: 5 + Math.random() * 16, p: Math.random() * 6.3, hot: Math.random() < 0.55 }));
    let id = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.clearRect(0, 0, w, h);
      for (const d of dust) {
        d.y -= d.v * dt;
        d.p += dt;
        if (d.y < -4) {
          d.y = h + 4;
          d.x = Math.random() * w;
        }
        const edge = Math.min(1, d.y / (h * 0.25), (h - d.y) / (h * 0.2));
        g.globalAlpha = Math.max(0, edge) * (0.35 + 0.35 * Math.sin(d.p * 2.1));
        g.fillStyle = d.hot ? "#ff8a3c" : "#ffe9d2";
        g.beginPath();
        g.arc(d.x + Math.sin(d.p) * 7, d.y, d.r, 0, 6.3);
        g.fill();
      }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [run]);

  return (
    <div ref={box} className={`relative ${className}`} role="img" aria-label="3D rendering of a drywall crew's kit: panel lift, work boot, 12-inch taping knives and a roll of joint tape">
      <div aria-hidden="true" className="absolute inset-[4%] rounded-full bg-[radial-gradient(closest-side,rgba(255,96,16,0.34),rgba(255,85,0,0.12)_55%,transparent)]" />
      {PIECES.map((p, i) => (
        <div
          key={p.name}
          aria-hidden="true"
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%` }}
        >
          <div className="kit-lean" style={{ "--depth": `${p.depth}px` } as CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already small WebP cut-outs */}
            <img
              src={withBase(`/img/crew/${p.name}.webp`)}
              alt=""
              width={p.wh[0]}
              height={p.wh[1]}
              decoding="async"
              className="kit-float h-auto w-full"
              style={{ "--sec": `${p.sec}s`, "--turn": `${p.turn}deg`, animationDelay: `${-i * 1.7}s`, animationPlayState: run ? "running" : "paused" } as CSSProperties}
            />
          </div>
        </div>
      ))}
      <canvas ref={sparks} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
