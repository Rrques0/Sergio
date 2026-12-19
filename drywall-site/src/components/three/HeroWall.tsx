"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/components/hooks/useReducedMotion";
import { useWebGL } from "@/components/hooks/useWebGL";
import { useInView } from "@/components/hooks/useInView";
import { WallLayersDiagram } from "./WallLayersDiagram";

const HeroWallCanvas = dynamic(() => import("./HeroWallCanvas"), { ssr: false, loading: () => null });

const STEPS = ["Studs", "Board", "Tape", "Mud", "Finish"];

/**
 * Hero visual. Static diagram renders first (no LCP cost); the WebGL canvas is
 * fetched after the browser goes idle, only when visible, only if motion is allowed.
 */
export function HeroWall({ scrollTarget }: { scrollTarget: string }) {
  const reduced = useReducedMotion();
  const webgl = useWebGL();
  const wrapper = useRef<HTMLDivElement>(null);
  const visible = useInView(wrapper, { rootMargin: "100px" });
  const progress = useRef(0);
  const [idle, setIdle] = useState(false);
  const [step, setStep] = useState(0);
  const use3d = !reduced && webgl && idle;

  useEffect(() => {
    if (reduced) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setIdle(true), { timeout: 1800 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setIdle(true), 900);
    return () => window.clearTimeout(id);
  }, [reduced]);

  useEffect(() => {
    if (!use3d) return;
    let cleanup = () => {};
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const trigger = ScrollTrigger.create({
        trigger: scrollTarget,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
        onUpdate: (self) => {
          // Finish the explode in the first ~55% of the hero scroll, while the canvas is still on screen.
          const p = Math.min(1, self.progress / 0.55);
          progress.current = p;
          setStep(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length)));
        },
      });
      cleanup = () => trigger.kill();
    })();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [use3d, scrollTarget]);

  return (
    <div ref={wrapper} className="relative aspect-square w-full max-w-[640px] lg:aspect-[5/4]">
      <div aria-hidden="true" className="absolute inset-[12%] rounded-full bg-safety/20 blur-[90px]" />
      {use3d ? (
        <div className="absolute inset-0">
          <HeroWallCanvas progress={progress} active={visible} />
        </div>
      ) : (
        <WallLayersDiagram className="absolute inset-0 h-full w-full" />
      )}
      {use3d && (
        <ol className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full border border-white/10 bg-carbon-900/80 p-1.5 text-[11px] font-bold tracking-wider uppercase backdrop-blur sm:text-xs" aria-label="Wall layers">
          {STEPS.map((s, i) => (
            <li key={s} className={`rounded-full px-2.5 py-1 transition-colors ${i <= step ? "bg-safety text-carbon-900" : "text-carbon-300"}`}>
              {s}
            </li>
          ))}
        </ol>
      )}
      {use3d && <p className="sr-only">Interactive 3D model of a wall assembly that separates into its layers as you scroll.</p>}
    </div>
  );
}
