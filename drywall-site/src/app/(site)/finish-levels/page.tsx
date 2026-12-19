import type { Metadata } from "next";
import { Sun } from "lucide-react";
import { CtaPair } from "@/components/site/CtaButtons";
import { FinalCta } from "@/components/site/FinalCta";
import { FinishTable } from "@/components/site/FinishTable";
import { Reveal } from "@/components/site/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";
import { FinishLevelSimulator } from "@/components/three/FinishLevelSimulator";
import { FinishStack } from "@/components/three/FinishStack";

export const metadata: Metadata = {
  title: "Drywall Finish Levels Explained (GA-214 Levels 0–5)",
  description:
    "Interactive guide to the Gypsum Association GA-214 drywall finish levels 0 through 5 — what each level includes, where it's used, and why Level 5 matters under raking light and glossy paint.",
  alternates: { canonical: "/finish-levels" },
};

export default function FinishLevelsPage() {
  return (
    <>
      {/* ─────────── HERO: exploded GA-214 stack ─────────── */}
      <section id="stack" className="noise relative overflow-hidden border-b border-white/8">
        <div aria-hidden="true" className="pointer-events-none absolute top-1/3 left-1/2 h-[30rem] w-[44rem] -translate-x-1/2 rounded-full bg-safety/8 blur-3xl" />
        <div className="container-x relative pt-10 pb-12 sm:pt-14">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-[2.1rem] leading-[1.06] font-bold sm:text-5xl">Drywall Finish Levels (GA-214 Standard)</h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-carbon-200">
              “Smooth walls” means different things to different crews. GA-214 defines six levels of finish — we agree on one in writing before we start.
            </p>
            <CtaPair className="mt-6 justify-center" quoteLabel="Ask which level you need" />
          </div>
          <FinishStack scrollTarget="#stack" className="mx-auto mt-4 aspect-[16/10] w-full max-w-5xl sm:aspect-[16/8]" />

          <div className="mx-auto mt-2 max-w-5xl">
            <FinishTable />
            <p className="mt-3 text-center text-sm text-carbon-400">Hover a row to lift that level out of the wall. Relative price compares finishing labor on the same job.</p>
          </div>
        </div>
      </section>

      {/* ─────────── LIGHTING SIMULATOR ─────────── */}
      <Section labelledBy="sim-title">
        <SectionHeading
          id="sim-title"
          eyebrow="Interactive lighting"
          title="Drag the light to “raking” and inspect the texture."
          intro="Raking light is the low, side-on sunlight from a window. Switch to glossy paint and watch what Level 4 can't hide."
        />
        <FinishLevelSimulator />
      </Section>

      <Section labelledBy="raking-title">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <p className="eyebrow mb-3">Why Level 5</p>
            <h2 id="raking-title" className="text-3xl leading-tight font-bold sm:text-4xl">
              Glossy paint and raking light show everything.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-carbon-200">
              At Level 4, the paper face of the board and the compound over the joints absorb paint differently. Under flat paint and soft light you will never notice. Under
              semi-gloss, or sunlight skimming down a long hallway, joints and fasteners can “flash” through. A Level 5 skim coat gives the whole wall one uniform surface.
            </p>
            <CtaPair className="mt-8" quoteLabel="Ask which level you need" />
          </Reveal>
          <Reveal delay={100}>
            <ul className="grid gap-3">
              {[
                ["Flat paint, normal light", "Level 4 is the standard choice."],
                ["Medium or heavy texture", "Level 3 is usually enough under texture."],
                ["Semi-gloss or gloss paint", "Plan on Level 5."],
                ["Tall walls, big windows, long hallways", "Raking light — consider Level 5."],
                ["Garage or tile backer", "Level 2."],
              ].map(([k, v]) => (
                <li key={k} className="card-dark flex items-start gap-4 p-5">
                  <Sun className="mt-0.5 h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
                  <div>
                    <p className="font-display font-bold">{k}</p>
                    <p className="text-carbon-200">{v}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Section>

      <FinalCta title="Not sure which level fits? Ask us." />
    </>
  );
}
