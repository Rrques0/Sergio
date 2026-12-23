"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { FinishTable } from "@/components/site/FinishTable";
import { useInView } from "@/components/hooks/useInView";
import { withBase } from "@/lib/site";
import data from "./levels.json";

const { width: W, height: H, out, gap, foot } = data.stack;
const [DX, DY] = [out[0]! * gap, out[1]! * gap]; // how far one layer sits from the next on screen, in inches of the picture
const [ALL_W, ALL_H] = [W + DX * 6, H + DY * 6];
const LAYERS = ["frame", "0", "1", "2", "3", "4", "5"] as const;

/**
 * The exploded wall: studs, then six boards, each finished to one GA-214 level. Every layer is its own rendered picture taken with a
 * straight-line camera, so sliding one along the pull-apart direction stays true. The table under it pulls the matching board forward.
 */
export function FinishLevels() {
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, { rootMargin: "-15% 0px", once: true });
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(-1);
  const open = ready && near;

  // hold the wall shut until every layer has arrived
  useEffect(() => {
    let on = true;
    const pics = [...(box.current?.querySelectorAll("img") ?? [])];
    void Promise.all(pics.map((p) => p.decode().catch(() => undefined))).then(() => on && setReady(true));
    return () => {
      on = false;
    };
  }, []);

  return (
    <>
      <div
        ref={box}
        role="img"
        aria-label="3D rendering of a wall pulled apart: bare studs, then six boards showing GA-214 finish levels 0 through 5"
        className="stack relative mx-auto mt-2 mb-10 w-full max-w-[43rem] sm:mt-4 sm:mb-12"
        style={{ aspectRatio: ALL_W / ALL_H, "--open": open ? 1 : 0.1 } as CSSProperties}
        onPointerLeave={(e) => e.pointerType === "mouse" && setActive(-1)}
      >
        {LAYERS.map((name, i) => (
          <div
            key={name}
            className="stack-layer absolute"
            data-on={(i > 0 && active === i - 1) || undefined}
            data-off={(active >= 0 && active !== i - 1) || undefined}
            style={{ width: `${(W / ALL_W) * 100}%`, "--i": i, "--dx": `${(DX / W) * 100}%`, "--dy": `${(DY / H) * 100}%` } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- cut-out layer, already sized for its slot */}
            <img src={withBase(`/img/levels/L${name}.webp`)} alt="" width={Math.round(W * 26)} height={Math.round(H * 26)} decoding="async" fetchPriority="high" className="block h-auto w-full" />
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute font-display text-sm font-bold transition-colors sm:text-lg ${active === i - 1 ? "text-safety" : "text-carbon-200"}`}
                style={{ left: `${foot[0]! * 100}%`, top: `${foot[1]! * 100 + 0.5}%` }}
              >
                L{name}
              </span>
            )}
          </div>
        ))}
        {/* the part of each board you can actually see and point at */}
        {LAYERS.slice(1).map((name, i) => (
          <span
            key={name}
            aria-hidden="true"
            className="absolute"
            style={{ left: `${((W * foot[0]! + DX * (i + 1)) / ALL_W) * 100}%`, top: `${((H * 0.12 + DY * (i + 1)) / ALL_H) * 100}%`, width: `${((i === 5 ? W * 0.85 : DX) / ALL_W) * 100}%`, height: `${((H * 0.86) / ALL_H) * 100}%` }}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            onClick={() => setActive((a) => (a === i ? -1 : i))}
          />
        ))}
      </div>
      <FinishTable active={active} onActive={setActive} />
    </>
  );
}
