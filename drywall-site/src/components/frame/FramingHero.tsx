"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/components/hooks/useReducedMotion";
import type { FrameEngine } from "./engine";
import { FrameView, type Moment } from "./FrameView";

const smooth = (x: number) => x * x * (3 - 2 * x);

/** Three floors frame themselves stick by stick, the dimensions draw in, and scrolling lifts the floors apart. */
export function FramingHero({ className = "" }: { className?: string }) {
  const still = useReducedMotion();
  const wake = useRef<() => void>(() => {});
  const scroll = useRef(0);
  const clock = useRef(0);

  useEffect(() => {
    if (still) return;
    const read = () => {
      scroll.current = smooth(Math.max(0, Math.min(1, (window.scrollY - 12) / (window.innerHeight * 0.38))));
      wake.current();
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [still]);

  const step = (e: FrameEngine, { dt, turn, held, late }: Moment) => {
    if (still) {
      e.build = 2;
      e.turn = turn;
      return "stop" as const;
    }
    if (late) clock.current = Math.max(clock.current, 9); // already seen finished: skip the build
    const t = (clock.current += dt);
    e.build = Math.min(1.12, t / 4.4);
    // once it stands, the floors lift a little by themselves to show that they can
    const hint = t > 5 && t < 8 ? 0.42 * Math.sin((Math.PI * (t - 5)) / 3) ** 2 : 0;
    e.open = Math.max(scroll.current, hint);
    e.turn = turn - 0.55 * (1 - smooth(Math.min(1, t / 5))) + (held ? 0 : 0.13 * Math.sin(Math.max(0, t - 5) * 0.32));
    return t < 8.2 ? ("fast" as const) : ("slow" as const);
  };

  return (
    <FrameView
      still="/img/frame/frame.webp"
      stillPhone="/img/frame/frame-phone.webp"
      alt="3D blueprint of a three-storey wood frame: studs, headers, plates and joists, with dimension lines"
      wakeRef={wake}
      onStep={step}
      className={className}
    />
  );
}
