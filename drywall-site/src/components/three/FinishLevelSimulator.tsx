"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { Sun, Sparkles, Layers } from "lucide-react";
import { finishLevels } from "@/config/company";
import { useReducedMotion } from "@/components/hooks/useReducedMotion";
import { useWebGL } from "@/components/hooks/useWebGL";
import { useInView } from "@/components/hooks/useInView";
import { FinishLevelDiagram } from "./FinishLevelDiagram";
import type { SurfaceView } from "./finishTextures";

const FinishLevelCanvas = dynamic(() => import("./FinishLevelCanvas"), { ssr: false, loading: () => null });

/** Interactive GA-214 visualizer: pick a level, sweep the light from raking to straight-on, flip the paint sheen. */
export function FinishLevelSimulator() {
  const [level, setLevel] = useState(4);
  const [lightAngle, setLightAngle] = useState(10);
  const [glossy, setGlossy] = useState(false);
  const [view, setView] = useState<SurfaceView>("painted");
  const reduced = useReducedMotion();
  const webgl = useWebGL();
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, { rootMargin: "300px", once: true });
  const visible = useInView(box, { rootMargin: "0px" });
  const show3d = webgl && !reduced && near;
  const current = finishLevels.find((l) => l.level === level)!;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-10">
      <div ref={box} className="relative overflow-hidden rounded-3xl border border-white/10 bg-carbon-800">
        <div className="relative aspect-[4/3] w-full">
          {show3d ? (
            <div className="absolute inset-0">
              <FinishLevelCanvas level={level} lightAngle={lightAngle} glossy={glossy} view={view} active={visible} />
            </div>
          ) : (
            <FinishLevelDiagram level={level} className="absolute inset-0 h-full w-full" />
          )}
          <div className="pointer-events-none absolute top-4 left-4 rounded-full bg-carbon-900/85 px-3 py-1.5 font-display text-sm font-bold backdrop-blur">
            Level {level} <span className="text-safety">{current.price}</span>
          </div>
          {show3d && (
            <div className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-carbon-900/85 px-3 py-1.5 text-xs font-semibold text-carbon-200 backdrop-blur">
              {lightAngle < 25 ? "Raking light" : lightAngle < 60 ? "Angled light" : "Straight-on light"} · {glossy ? "Glossy paint" : "Flat paint"}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <fieldset>
          <legend className="mb-3 flex items-center gap-2 font-display text-sm font-bold tracking-wider text-carbon-200 uppercase">
            <Layers className="h-4 w-4 text-safety" aria-hidden="true" /> Finish level
          </legend>
          <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="GA-214 finish level">
            {finishLevels.map((l) => (
              <button
                key={l.level}
                type="button"
                role="radio"
                aria-checked={level === l.level}
                onClick={() => setLevel(l.level)}
                className={`min-h-12 rounded-xl border font-display text-lg font-black transition ${
                  level === l.level ? "border-safety bg-safety text-carbon-900" : "border-white/12 bg-carbon-800 text-plaster hover:border-white/30"
                }`}
              >
                L{l.level}
              </button>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-white/8 bg-carbon-800 p-5" aria-live="polite">
            <p className="font-display text-lg font-bold">{current.definition}</p>
            <p className="mt-2 text-carbon-200">
              <span className="font-semibold text-plaster">Where it&apos;s used:</span> {current.whereUsed}
            </p>
          </div>
        </fieldset>

        <div className={show3d ? "" : "opacity-60"}>
          <label htmlFor="light-angle" className="mb-3 flex items-center justify-between gap-2 font-display text-sm font-bold tracking-wider text-carbon-200 uppercase">
            <span className="flex items-center gap-2">
              <Sun className="h-4 w-4 text-safety" aria-hidden="true" /> Light angle
            </span>
            <span className="font-sans text-xs tracking-normal text-carbon-300 normal-case">Raking ← → Straight-on</span>
          </label>
          <input
            id="light-angle"
            type="range"
            min={4}
            max={90}
            value={lightAngle}
            disabled={!show3d}
            onChange={(e) => setLightAngle(Number(e.target.value))}
            aria-valuetext={`${lightAngle} degrees from the wall`}
            className="h-3 w-full cursor-pointer accent-[#ff5500]"
          />
          <p className="mt-2 text-sm text-carbon-300">Raking sunlight from a window skims across the wall and exposes every ridge and seam. That is when Level 5 earns its price.</p>
        </div>

        <div className={`grid grid-cols-2 gap-3 ${show3d ? "" : "opacity-60"}`}>
          <ToggleGroup
            label="Paint sheen"
            icon={<Sparkles className="h-4 w-4 text-safety" aria-hidden="true" />}
            disabled={!show3d}
            options={[
              { label: "Flat", active: !glossy, onClick: () => setGlossy(false) },
              { label: "Glossy", active: glossy, onClick: () => setGlossy(true) },
            ]}
          />
          <ToggleGroup
            label="Surface"
            icon={<Layers className="h-4 w-4 text-safety" aria-hidden="true" />}
            disabled={!show3d}
            options={[
              { label: "Painted", active: view === "painted", onClick: () => setView("painted") },
              { label: "Raw", active: view === "raw", onClick: () => setView("raw") },
            ]}
          />
        </div>
        {!show3d && (
          <p className="text-sm text-carbon-300">
            {reduced ? "Reduced motion is on, so you're seeing the static cross-section diagram." : "Showing the cross-section diagram on this device."}
          </p>
        )}
      </div>
    </div>
  );
}

function ToggleGroup({
  label,
  icon,
  options,
  disabled,
}: {
  label: string;
  icon: React.ReactNode;
  options: { label: string; active: boolean; onClick: () => void }[];
  disabled: boolean;
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 flex items-center gap-2 font-display text-sm font-bold tracking-wider text-carbon-200 uppercase">
        {icon} {label}
      </p>
      <div className="grid grid-cols-2 rounded-xl border border-white/12 bg-carbon-800 p-1">
        {options.map((o) => (
          <button
            key={o.label}
            type="button"
            disabled={disabled}
            aria-pressed={o.active}
            onClick={o.onClick}
            className={`min-h-11 rounded-lg text-[15px] font-semibold transition ${o.active ? "bg-plaster text-carbon-900" : "text-carbon-200 hover:text-plaster"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
