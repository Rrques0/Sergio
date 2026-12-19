"use client";

import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { MoveHorizontal } from "lucide-react";

const TILT = 9;

/**
 * Kinetic before/after comparison. Drag anywhere (mouse, pen, or touch), or use
 * arrow keys on the focused handle. The range input carries the accessible value.
 */
export function BeforeAfterSlider({
  before,
  after,
  label,
  beforeLabel = "Before",
  afterLabel = "After",
  initial = 50,
  className = "",
  diagonal = false,
}: {
  before: ReactNode;
  after: ReactNode;
  label: string;
  beforeLabel?: string;
  afterLabel?: string;
  initial?: number;
  className?: string;
  /** Split along a tilted, glowing line instead of a vertical one. */
  diagonal?: boolean;
}) {
  const [pos, setPos] = useState(initial);
  const [dragging, setDragging] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inputId = useId();

  const setFromClientX = useCallback((clientX: number) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(100, Math.max(0, pct)));
  }, []);

  return (
    <div className={`group relative ${className}`}>
      <div
        ref={ref}
        className="relative aspect-[4/3] w-full cursor-ew-resize touch-pan-y overflow-hidden rounded-2xl bg-carbon-700 select-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          setFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) setFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <div className="absolute inset-0 [&>*]:h-full [&>*]:w-full [&>*]:object-cover">{after}</div>
        <div
          className="absolute inset-0 [&>*]:h-full [&>*]:w-full [&>*]:object-cover"
          style={{ clipPath: diagonal ? `polygon(0 0, ${pos + TILT}% 0, ${pos - TILT}% 100%, 0 100%)` : `inset(0 ${100 - pos}% 0 0)` }}
          aria-hidden="true"
        >
          {before}
        </div>

        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-carbon-900/80 px-3 py-1 text-xs font-bold tracking-wider text-plaster uppercase backdrop-blur">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-safety px-3 py-1 text-xs font-bold tracking-wider text-carbon-900 uppercase">{afterLabel}</span>

        {diagonal && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <line x1={pos + TILT} y1="0" x2={pos - TILT} y2="100" stroke="#ff5500" strokeWidth="10" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
            <line x1={pos + TILT} y1="0" x2={pos - TILT} y2="100" stroke="#ff7a2a" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        <div className="pointer-events-none absolute inset-y-0" style={{ left: `${pos}%` }} aria-hidden="true">
          {!diagonal && <div className="absolute inset-y-0 -ml-px w-0.5 bg-safety shadow-[0_0_18px_rgba(255,85,0,0.9)]" />}
          <div
            className={`absolute top-1/2 -ml-6 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border-2 border-safety shadow-[0_0_28px_rgba(255,85,0,0.75)] backdrop-blur transition-transform ${diagonal ? "bg-safety text-carbon-900" : "bg-carbon-900/90 text-safety"} ${dragging ? "scale-110" : "group-hover:scale-105"}`}
          >
            <MoveHorizontal className="h-5 w-5" />
          </div>
        </div>
      </div>

      <label htmlFor={inputId} className="sr-only">
        {label}: drag to compare before and after
      </label>
      <input
        id={inputId}
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(pos)}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-valuetext={`${Math.round(pos)}% before shown`}
        className="peer absolute inset-x-0 bottom-0 h-full w-full cursor-ew-resize opacity-0 focus-visible:outline-none"
        style={{ pointerEvents: "none" }}
      />
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-safety peer-focus-visible:ring-4" aria-hidden="true" />
    </div>
  );
}
