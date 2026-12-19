"use client";

import dynamic from "next/dynamic";
import { FinishLevelDiagram } from "./FinishLevelDiagram";
import { LazyScene } from "./LazyScene";
import { finishStackStore } from "./finishStackStore";

const FinishStackCanvas = dynamic(() => import("./FinishStackCanvas"), { ssr: false, loading: () => null });

export function FinishStack({ className = "", scrollTarget }: { className?: string; scrollTarget?: string }) {
  return (
    <LazyScene
      Scene={FinishStackCanvas}
      fallback={<FinishLevelDiagram level={4} />}
      scrollTarget={scrollTarget}
      scrollStart="top 70%"
      scrollEnd="bottom 30%"
      className={className}
      label="Exploded wall: bare studs, then six drywall panels showing GA-214 finish levels 0 through 5"
    >
      {[0, 1, 2, 3, 4, 5].map((l) => (
        <span
          key={l}
          ref={(el) => {
            finishStackStore.labels[l] = el;
          }}
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 font-display text-sm font-bold text-carbon-200 opacity-0 transition-opacity"
        >
          L{l}
        </span>
      ))}
    </LazyScene>
  );
}
