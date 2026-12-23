"use client";

import { useRef, useState } from "react";
import { useReducedMotion } from "@/components/hooks/useReducedMotion";
import type { FrameEngine } from "./engine";
import { FrameView, type Moment } from "./FrameView";
import type { Count } from "./model";

const num = (n: number) => Math.round(n).toLocaleString("en-US");

/** The same building, hung with board sheet by sheet while the count runs. Every number comes from the model's own geometry. */
export function Takeoff({ counts, total }: { counts: Count[]; total: Count }) {
  const still = useReducedMotion();
  const wake = useRef<() => void>(() => {});
  const clock = useRef(0);
  const area = useRef<HTMLSpanElement>(null);
  const goal = useRef(-1);
  const [pick, setPick] = useState(-1);
  const c = pick < 0 ? total : counts[pick]!;

  const choose = (level: number) => {
    goal.current = level;
    clock.current = Math.max(clock.current, 99); // no waiting for the rest of the crew
    setPick(level);
    wake.current();
  };

  const step = (e: FrameEngine, { dt, turn, held }: Moment) => {
    const t = (clock.current += dt);
    e.hang = still ? 2 : Math.min(1.12, Math.max(0, t - 0.5) / 6.5);
    e.pick = goal.current;
    e.turn = turn + (held || still ? 0 : 0.12 * Math.sin(t * 0.3));
    if (still) e.settle();
    if (area.current) area.current.textContent = num(e.hung(goal.current));
    return still ? ("stop" as const) : t < 7.6 ? ("fast" as const) : ("slow" as const);
  };

  return (
    <div>
      <FrameView
        board
        still="/img/frame/board.webp"
        alt="3D blueprint of the same building with drywall hung on every wall and ceiling"
        wakeRef={wake}
        onStep={step}
        className="aspect-[12/11] w-full"
      />
      <div role="group" aria-label="Show one floor" className="mt-3 flex flex-wrap justify-center gap-2">
        {["All", "Level 1", "Level 2", "Level 3"].map((name, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={pick === i - 1}
            onClick={() => choose(i - 1)}
            className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition ${pick === i - 1 ? "border-safety bg-safety text-carbon-900" : "border-white/15 bg-white/5 text-plaster hover:border-safety hover:text-safety"}`}
          >
            {name}
          </button>
        ))}
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-4">
        {[
          ["Board", <span key="a" ref={area}>{num(c.walls + c.ceilings)}</span>, "sq ft"],
          ["Walls", num(c.wallSheets), "sheets, 54″ × 12′"],
          ["Ceilings", num(c.ceilingSheets), "sheets, 4′ × 12′"],
          ["Tape", num(c.tape), "ft, seams + corners"],
        ].map(([label, value, unit]) => (
          <div key={label as string} className="bg-[#0b1726] px-4 py-3.5">
            <dt className="text-xs font-semibold tracking-wider text-[#8fa9c4] uppercase">{label}</dt>
            <dd className="mt-0.5 font-display text-2xl font-bold tabular-nums">
              {value}
              <span className="block font-sans text-xs font-normal text-[#a9bdd2]">{unit}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-center text-xs text-[#8fa9c4]">Counted from this sample building: openings taken out, 10% waste added to the sheets. Yours is figured from your plans.</p>
    </div>
  );
}
