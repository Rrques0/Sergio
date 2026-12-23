"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Lightbulb, MousePointerClick, X } from "lucide-react";
import { useWebGL } from "@/components/hooks/useWebGL";
import { useInView } from "@/components/hooks/useInView";
import { CtaPair } from "@/components/site/CtaButtons";
import { TrustBar } from "@/components/site/TrustBar";
import { company } from "@/config/company";
import { partById, partCount, partGroups, partOrder, screwCount } from "@/config/parts";
import { withBase } from "@/lib/site";
import { BEAT, clamp01, seamX } from "./timeline";
import { live, story, useStory } from "./store";

const StoryCanvas = dynamic(() => import("./StoryCanvas"), { ssr: false, loading: () => null });

/** Which piece of text is showing at each point of the scroll. */
type Beat = "hero" | "seam" | "apart" | "end" | "none";
function beatAt(p: number): Beat {
  if (p < 0.045) return "hero";
  if (p > BEAT.seam[0] - 0.015 && p < BEAT.seam[1] + 0.015) return "seam";
  if (p > BEAT.apart[0] - 0.02 && p < BEAT.close[0] - 0.005) return "apart";
  if (p > BEAT.close[0] + 0.05) return "end";
  return "none";
}

/** Stops along the seam: how wide the mud is once each coat is on. `at` is inches from the corner. */
const STOPS = [
  { at: 88, label: "Tape", width: "2 in", note: "Paper tape bedded over the joint" },
  { at: 80, label: "Coat 1", width: "6 in", note: "Fills the joint and covers the tape" },
  { at: 70, label: "Coat 2", width: "10 in", note: "Spread wider so the edge thins out" },
  { at: 60, label: "Coat 3", width: "12 in", note: "Feathered out to nothing" },
  { at: 52, label: "Skim coat", width: "Whole wall", note: "Level 5: every inch of paper covered" },
  { at: 46, label: "Primer", width: "Whole wall", note: "Evens out how the paint soaks in" },
  { at: 40, label: "Paint", width: "Gone.", note: "Same wall. Same joint. Nothing to see." },
];

const SEAM_COPY = "Two sheets meet right here. Each pass of mud goes on wider than the last, until a light held flat to the wall finds nothing.";

/** A soft click, only ever played when the visitor presses the switch. */
function clickSound() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new Ctx();
    const n = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.004));
    const s = ac.createBufferSource();
    s.buffer = n;
    const f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 2100;
    const g = ac.createGain();
    g.gain.value = 0.5;
    s.connect(f).connect(g).connect(ac.destination);
    s.start();
    window.setTimeout(() => void ac.close(), 400);
  } catch {
    /* no audio: the light still comes on */
  }
}

const REDUCE = "(prefers-reduced-motion: reduce)";
const watchReduce = (cb: () => void) => {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const never = () => () => {};

export function WallStory() {
  // the server sends the live version, so most visitors see the dark room from the first paint
  const reduced = useSyncExternalStore(watchReduce, () => window.matchMedia(REDUCE).matches, () => false);
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  const webgl = useWebGL();
  return reduced || (hydrated && !webgl) ? <StillStory /> : <LiveStory />;
}

function HeroCopy({ children }: { children?: React.ReactNode }) {
  return (
    <div className="max-w-xl md:max-w-[24rem] lg:max-w-[29rem] xl:max-w-xl">
      <h1 className="text-[2.45rem] leading-[1.02] font-bold sm:text-5xl lg:text-6xl xl:text-[4.1rem]">A Construction Manager Runs Every Job.</h1>
      <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-carbon-200 sm:mt-5 sm:text-lg">
        Call back within {company.promises.callBackWithin}. Written quote within {company.promises.quoteWithin}. Clean job site, and we show up when we say we will.
      </p>
      <CtaPair className="mt-7 hidden md:flex md:max-xl:flex-col md:max-xl:items-start" quoteLabel="Get a Quote" />
      <TrustBar className="mt-7 hidden md:flex" />
      {children}
    </div>
  );
}

/** Reduced motion, or no 3D support: the same story in still pictures. */
function StillStory() {
  return (
    <section id="hero" className="relative overflow-hidden border-b border-white/8 bg-[#07090c]" aria-label="How a wall goes together">
      <div className="relative -mt-16 min-h-[100svh] pt-16 lg:-mt-18 lg:pt-18">
        <Poster lit />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,9,12,0.88)_0%,rgba(7,9,12,0.55)_34%,transparent_56%)] md:bg-[linear-gradient(90deg,rgba(7,9,12,0.82)_0%,rgba(7,9,12,0.45)_34%,transparent_58%)]" />
        <div className="container-x relative flex min-h-[calc(100svh-4.5rem)] items-start pt-8 md:items-center md:pt-0">
          <HeroCopy />
        </div>
      </div>

      <div className="container-x grid gap-8 py-16 lg:grid-cols-[1.5fr_1fr] lg:items-center lg:gap-12">
        <Still name="seam" width={1600} height={900} alt="A taping knife pulling joint compound over a taped drywall seam" />
        <div>
          <h2 className="text-4xl leading-none font-bold lg:text-5xl">Find the seam.</h2>
          <p className="mt-3 text-lg leading-relaxed text-carbon-200">{SEAM_COPY}</p>
          <dl className="mt-5 divide-y divide-white/8 border-y border-white/8">
            {STOPS.map((s) => (
              <div key={s.label} className="flex items-baseline justify-between gap-4 py-2">
                <dt className="font-display font-semibold">{s.label}</dt>
                <dd className="font-display font-semibold text-safety">{s.width}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="container-x pb-16">
        <h2 className="text-4xl leading-none font-bold lg:text-5xl">Take it apart.</h2>
        <p className="mt-3 text-lg text-carbon-200">
          {partCount} parts in one corner. {screwCount} of them are screws.
        </p>
        <Still name="apart" width={1600} height={900} alt="The same corner pulled apart: paint, primer, mud, tape, drywall, insulation and studs" className="mt-6" />
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {partGroups.map((g) => (
            <details key={g.label} className="rounded-xl border border-white/12 bg-carbon-900/60 px-4 open:pb-3">
              <summary className="min-h-11 cursor-pointer py-3 font-display text-lg font-semibold">{g.label}</summary>
              <ul className="divide-y divide-white/8 border-t border-white/8">
                {g.ids.map((id) => {
                  const part = partById.get(id)!;
                  return (
                    <li key={id} className="py-3">
                      <p className="font-semibold">{part.name}</p>
                      <p className="text-carbon-200">{part.why}</p>
                      <p className="mt-1 text-[15px] text-carbon-300">{part.specs.map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Still({ name, width, height, alt, className = "" }: { name: string; width: number; height: number; alt: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
    <img src={withBase(`/img/story/${name}.webp`)} width={width} height={height} alt={alt} loading="lazy" decoding="async" className={`h-auto w-full rounded-2xl border border-white/10 ${className}`} />
  );
}

function Poster({ lit = false }: { lit?: boolean }) {
  const name = lit ? "hero-lit" : "hero-dark";
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={withBase(`/img/story/${name}-phone.webp`)} />
      <img src={withBase(`/img/story/${name}.webp`)} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
    </picture>
  );
}

function LiveStory() {
  const wrap = useRef<HTMLElement>(null);
  const gauge = useRef<HTMLDivElement>(null);
  const visible = useInView(wrap, { rootMargin: "120px" });
  const { awake, ready, selected } = useStory();
  const [mount, setMount] = useState(false);
  const [beat, setBeat] = useState<Beat>("hero");
  const [stop, setStop] = useState(0);

  // load the 3D once the page has painted
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const id = window.setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(() => setMount(true), { timeout: 900 }) : setMount(true)), 120);
    return () => window.clearTimeout(id);
  }, []);

  // scroll → timeline
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      const p = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      live.p = p;
      if (p > 0.012 && !story.get().awake) story.set({ awake: true });
      const b = beatAt(p);
      setBeat(b);
      if (b !== "apart" && story.get().selected) story.select(null);
      const x = seamX(p);
      let i = 0;
      while (i < STOPS.length - 1 && x < STOPS[i + 1]!.at + 3) i++;
      setStop(i);
      gauge.current?.style.setProperty("--g", String(clamp01((88 - x) / (88 - 40))));
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);

  // nobody pressed the switch: turn it on for them
  useEffect(() => {
    if (!ready || awake) return;
    const id = window.setTimeout(() => {
      if (!document.hidden) story.set({ awake: true });
    }, 4200);
    return () => window.clearTimeout(id);
  }, [ready, awake]);

  const wake = useCallback(() => {
    clickSound();
    story.set({ awake: true });
  }, []);

  const on = (b: Beat) => (beat === b ? "visible translate-y-0 opacity-100" : "invisible translate-y-3 opacity-0");
  const fade = "transition-[opacity,transform,visibility] duration-500 ease-out";

  return (
    <section id="hero" ref={wrap} className="relative -mt-16 h-[640svh] bg-[#07090c] md:h-[700svh] lg:-mt-18" aria-label="How a wall goes together">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <Poster />
        {mount && (
          <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
            <StoryCanvas active={visible} />
          </div>
        )}
        {/* keeps the words readable over the picture */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(7,9,12,0.88)_0%,rgba(7,9,12,0.55)_34%,transparent_56%)] md:bg-[linear-gradient(90deg,rgba(7,9,12,0.82)_0%,rgba(7,9,12,0.45)_34%,transparent_58%)] ${fade} ${beat === "hero" || beat === "end" ? "opacity-100" : "opacity-0"}`} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#07090c] to-transparent md:h-24" />

        <a href="#services" className="sr-only focus:not-sr-only focus:absolute focus:top-20 focus:left-4 focus:z-20 focus:rounded-lg focus:bg-safety focus:px-4 focus:py-2 focus:text-carbon-900">
          Skip the 3D wall
        </a>

        {/* 1 · hero */}
        <div className={`pointer-events-none absolute inset-0 ${fade} ${on("hero")}`}>
          <div className="container-x flex h-full items-start pt-22 md:items-center md:pt-18">
            <div className="[&_a]:pointer-events-auto [&_button]:pointer-events-auto">
              <HeroCopy>
                <WakeButton awake={awake} onClick={wake} className="mt-8 hidden md:inline-flex" />
              </HeroCopy>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-[6.25rem] flex justify-center md:hidden">
            <WakeButton awake={awake} onClick={wake} className="pointer-events-auto inline-flex" />
          </div>
          <p aria-hidden="true" className={`absolute inset-x-0 bottom-24 text-center font-display text-sm font-semibold tracking-wide text-carbon-200 transition-opacity delay-700 duration-700 md:bottom-7 ${awake ? "opacity-100" : "opacity-0"}`}>
            Scroll to look closer <span className="ml-1 inline-block animate-bounce text-safety">↓</span>
          </p>
        </div>

        {/* 2 · the seam */}
        <div className={`pointer-events-none absolute inset-0 ${fade} ${on("seam")}`}>
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,9,12,.8),transparent_34%)] md:bg-[radial-gradient(90%_70%_at_0%_100%,rgba(7,9,12,.85),transparent_70%),linear-gradient(270deg,rgba(7,9,12,.82),transparent_34%)]" />
          <div className="container-x relative h-full">
            <div className="absolute top-24 right-5 left-5 max-w-md md:top-auto md:right-auto md:bottom-16 md:left-8">
              <h2 className="text-4xl leading-none font-bold [text-shadow:0_2px_24px_rgba(0,0,0,.8)] sm:text-5xl lg:text-6xl">{stop >= 6 ? "Gone." : "Find the seam."}</h2>
              <p className="mt-3 text-base leading-relaxed text-plaster/90 [text-shadow:0_1px_12px_rgba(0,0,0,.9)] sm:text-lg">
                {stop >= 6 ? "The joint is still there, right behind the dotted line. That is the job." : SEAM_COPY}
              </p>
            </div>
            <div ref={gauge} className="absolute inset-x-5 bottom-24 md:inset-x-auto md:top-1/2 md:right-8 md:bottom-auto md:h-[22rem] md:w-56 md:-translate-y-1/2">
              {/* phone: one line and the current stop */}
              <div className="rounded-xl border border-white/12 bg-carbon-950/75 px-4 py-3 backdrop-blur-sm md:hidden">
                <div className="flex items-baseline justify-between gap-3 font-display">
                  <span className="text-lg font-bold">{STOPS[stop]!.label}</span>
                  <span className="text-lg font-bold text-safety">{STOPS[stop]!.width}</span>
                </div>
                <p className="mt-0.5 text-sm text-carbon-200">{STOPS[stop]!.note}</p>
                <div className="relative mt-2.5 h-0.5 bg-white/20">
                  <div className="absolute inset-y-0 left-0 bg-safety" style={{ width: "calc(var(--g,0) * 100%)" }} />
                </div>
              </div>
              {/* desktop: a vertical gauge */}
              <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-px bg-white/25 md:block">
                <div className="absolute inset-x-0 top-0 w-0.5 bg-safety" style={{ height: "calc(var(--g,0) * 100%)" }} />
                <div className="absolute -left-[5px] h-[11px] w-[11px] -translate-y-1/2 rounded-full bg-safety shadow-[0_0_18px_4px_rgba(255,85,0,.6)]" style={{ top: "calc(var(--g,0) * 100%)" }} />
              </div>
              <ul className="hidden h-full md:block">
                {STOPS.map((s, i) => (
                  <li key={s.label} className={`absolute left-6 -translate-y-1/2 transition-opacity duration-300 ${i === stop ? "opacity-100" : i < stop ? "opacity-70" : "opacity-55"}`} style={{ top: `${((88 - s.at) / (88 - 40)) * 100}%` }}>
                    <span className="flex items-baseline gap-2 font-display leading-tight [text-shadow:0_1px_10px_rgba(0,0,0,.9)]">
                      <span className="text-[15px] font-bold">{s.label}</span>
                      <span className={`text-[15px] font-bold ${i === stop ? "text-safety" : "text-carbon-200"}`}>{s.width}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* 3 · take it apart */}
        <div className={`pointer-events-none absolute inset-0 ${fade} ${on("apart")}`}>
          <div className="container-x relative h-full">
            <div className={`absolute top-22 right-5 left-5 transition-opacity duration-300 md:top-28 md:right-auto md:left-8 ${selected ? "opacity-0" : "opacity-100"}`}>
              <h2 className="text-4xl leading-none font-bold sm:text-5xl lg:text-6xl">Take it apart.</h2>
              <p className="mt-3 max-w-xs text-base text-carbon-200 sm:text-lg md:max-w-[13rem] xl:max-w-xs">
                {partCount} parts in one corner. {screwCount} of them are screws.
              </p>
              <p className="mt-3 inline-flex items-center gap-2 font-display text-[15px] font-semibold text-plaster">
                <MousePointerClick className="h-4.5 w-4.5 text-safety" aria-hidden="true" /> Drag to turn it. Tap a piece.
              </p>
            </div>
            <PartsBar />
          </div>
          <SpecCard />
        </div>

        {/* 4 · back together */}
        <div className={`pointer-events-none absolute inset-0 ${fade} ${on("end")}`}>
          <div className="container-x flex h-full items-start pt-24 md:items-center md:pt-18">
            <div className="max-w-xl [&_a]:pointer-events-auto">
              <h2 className="text-[2.45rem] leading-[1.03] font-bold sm:text-5xl lg:text-6xl">One construction manager checks every layer.</h2>
              <p className="mt-4 max-w-md text-[17px] leading-relaxed text-carbon-200 sm:text-lg">That is the promise behind every job we take: a construction manager runs it, start to finish.</p>
              <CtaPair className="mt-7 hidden md:flex" quoteLabel="Get a Quote" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function WakeButton({ awake, onClick, className }: { awake: boolean; onClick: () => void; className: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={awake}
      className={`min-h-11 items-center gap-2.5 rounded-full border px-4 font-display text-[15px] font-semibold transition duration-500 ${className} ${awake ? "!pointer-events-none translate-y-1 border-white/10 text-carbon-300 opacity-0" : "border-safety/70 bg-carbon-900/70 text-plaster hover:bg-safety/15"}`}
    >
      <span className="relative inline-flex">
        <Lightbulb className="h-5 w-5 text-safety" aria-hidden="true" />
        {!awake && <span className="absolute inset-0 animate-pulse-ring rounded-full border border-safety" aria-hidden="true" />}
      </span>
      Turn on the work light
    </button>
  );
}

function PartsBar() {
  const { selected } = useStory();
  return (
    <div className={`absolute inset-x-0 bottom-[5.5rem] transition-opacity duration-300 md:bottom-8 ${selected ? "max-md:pointer-events-none max-md:opacity-0" : ""}`}>
      <ul className="pointer-events-auto flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:justify-center md:px-8" aria-label="Pick a group of parts">
        {partGroups.map((g) => {
          const active = selected !== null && g.ids.includes(selected);
          return (
            <li key={g.label} className="shrink-0">
              <button
                type="button"
                onClick={() => story.select(g.ids[0]!)}
                aria-pressed={active}
                className={`min-h-11 rounded-full border px-4 font-display text-[15px] font-semibold whitespace-nowrap transition ${active ? "border-safety bg-safety text-carbon-900" : "border-white/18 bg-carbon-900/70 text-plaster backdrop-blur-sm hover:border-safety/70"}`}
              >
                {g.label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SpecCard() {
  const { selected } = useStory();
  const [shown, setShown] = useState<string>(partOrder[0]!);
  const heading = useRef<HTMLHeadingElement>(null);
  if (selected && selected !== shown) setShown(selected);
  const part = partById.get(shown)!;
  const group = partGroups.find((g) => g.ids.includes(shown));

  const step = useCallback((d: number) => {
    const cur = story.get().selected;
    if (!cur) return;
    const i = partOrder.indexOf(cur);
    story.select(partOrder[(i + d + partOrder.length) % partOrder.length]!);
  }, []);

  useEffect(() => {
    if (!selected) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") story.select(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [selected, step]);

  return (
    <aside
      aria-hidden={!selected}
      aria-live="polite"
      aria-labelledby="part-name"
      inert={!selected}
      className={`pointer-events-auto absolute inset-x-3 bottom-[5.25rem] max-h-[52svh] overflow-y-auto rounded-2xl border border-white/12 bg-carbon-900/92 p-5 shadow-2xl backdrop-blur-md transition duration-500 ease-out md:inset-x-auto md:top-1/2 md:right-8 md:bottom-auto md:max-h-[76svh] md:w-[24rem] md:-translate-y-1/2 md:p-6 lg:right-[max(2rem,calc(50vw-38rem))] ${selected ? "translate-x-0 opacity-100 max-md:translate-y-0" : "opacity-0 max-md:translate-y-8 md:translate-x-8"}`}
      data-lenis-prevent
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-safety">{group?.label}</p>
          <h3 id="part-name" ref={heading} className="mt-0.5 text-2xl leading-tight font-bold md:text-3xl">
            {part.name}
          </h3>
        </div>
        <button type="button" onClick={() => story.select(null)} aria-label="Put it back" className="-mt-1 -mr-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 hover:border-white/35">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <dl className="mt-3 divide-y divide-white/8 border-y border-white/8 text-[15px] md:mt-4 md:text-base">
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-carbon-300">Made of</dt>
          <dd className="text-right font-semibold">{part.material}</dd>
        </div>
        {part.specs.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2">
            <dt className="shrink-0 text-carbon-300">{k}</dt>
            <dd className="text-right font-semibold">{v}</dd>
          </div>
        ))}
        {part.layer !== "tool" && (
          <div className="flex justify-between gap-4 py-2">
            <dt className="text-carbon-300">In this corner</dt>
            <dd className="text-right font-semibold">{part.count}</dd>
          </div>
        )}
      </dl>
      <p className="mt-3 text-[15px] leading-relaxed text-carbon-200 md:mt-4 md:text-base">{part.why}</p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button type="button" onClick={() => step(-1)} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/15 px-3 font-display text-[15px] font-semibold hover:border-white/35">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Back
        </button>
        <span className="text-sm text-carbon-300 tabular-nums">
          {partOrder.indexOf(shown) + 1} / {partOrder.length}
        </span>
        <button type="button" onClick={() => step(1)} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/15 px-3 font-display text-[15px] font-semibold hover:border-white/35">
          Next <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
