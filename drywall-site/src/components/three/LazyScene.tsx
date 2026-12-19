"use client";

import { useEffect, useRef, useState, type ComponentType, type MutableRefObject, type ReactNode } from "react";
import { useReducedMotion } from "@/components/hooks/useReducedMotion";
import { useWebGL } from "@/components/hooks/useWebGL";
import { useInView } from "@/components/hooks/useInView";

export type SceneProps = {
  /** 0 → 1, written by ScrollTrigger (or left at 0). Never triggers a React render. */
  progress: MutableRefObject<number>;
  /** False when the canvas is off screen: the scene stops rendering. */
  active: boolean;
  /** True when the visitor asked for reduced motion: the scene renders still frames only. */
  still: boolean;
};

type Props = {
  /** A dynamic() component that renders an R3F <Canvas>. */
  Scene: ComponentType<SceneProps>;
  /** Static artwork shown before the scene loads, and instead of it without WebGL. */
  fallback: ReactNode;
  className?: string;
  /** Selector of the element whose scroll drives `progress`. Omit for no scroll link. */
  scrollTarget?: string;
  /** Scroll window, as GSAP start/end strings. */
  scrollStart?: string;
  scrollEnd?: string;
  label: string;
  children?: ReactNode;
};

/**
 * Shared loader for every 3D scene on the site:
 * - the static fallback paints first (no LCP cost),
 * - the WebGL bundle is fetched once the browser is idle,
 * - rendering pauses while the canvas is off screen,
 * - reduced-motion visitors get a still render, no scroll animation.
 */
export function LazyScene({ Scene, fallback, className = "", scrollTarget, scrollStart = "top 80%", scrollEnd = "bottom top", label, children }: Props) {
  const reduced = useReducedMotion();
  const webgl = useWebGL();
  const wrapper = useRef<HTMLDivElement>(null);
  const visible = useInView(wrapper, { rootMargin: "150px" });
  const progress = useRef(0);
  const [idle, setIdle] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const use3d = webgl && idle;

  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setIdle(true), { timeout: 1600 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setIdle(true), 700);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!use3d) return;
    const id = window.setTimeout(() => setLoaded(true), 60);
    return () => window.clearTimeout(id);
  }, [use3d]);

  useEffect(() => {
    if (!use3d || reduced || !scrollTarget) return;
    let cleanup = () => {};
    let cancelled = false;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      const trigger = ScrollTrigger.create({
        trigger: scrollTarget,
        start: scrollStart,
        end: scrollEnd,
        scrub: 0.6,
        onUpdate: (self) => {
          progress.current = self.progress;
        },
      });
      cleanup = () => trigger.kill();
    })();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [use3d, reduced, scrollTarget, scrollStart, scrollEnd]);

  return (
    <div ref={wrapper} className={`relative isolate ${className}`} role="img" aria-label={label}>
      <div className={`absolute inset-0 transition-opacity duration-700 ${use3d && loaded ? "opacity-0" : "opacity-100"}`} aria-hidden="true">
        {fallback}
      </div>
      {use3d && (
        <div className={`absolute inset-0 transition-opacity duration-700 ${loaded ? "opacity-100" : "opacity-0"}`} aria-hidden="true">
          <Scene progress={progress} active={visible} still={reduced} />
        </div>
      )}
      {children}
    </div>
  );
}
