import type { Metadata } from "next";
import Image from "next/image";
import { Camera, Sun } from "lucide-react";
import { finishLevels } from "@/config/company";
import { CtaPair } from "@/components/site/CtaButtons";
import { FinalCta } from "@/components/site/FinalCta";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";
import { FinishLevelSimulator } from "@/components/three/FinishLevelSimulator";

export const metadata: Metadata = {
  title: "Drywall Finish Levels Explained (GA-214 Levels 0–5)",
  description:
    "Interactive guide to the Gypsum Association GA-214 drywall finish levels 0 through 5 — what each level includes, where it's used, and why Level 5 matters under raking light and glossy paint.",
  alternates: { canonical: "/finish-levels" },
};

function PriceIndicator({ price }: { price: string }) {
  return (
    <span aria-label={`Relative price: ${price.length} of 4`} className="font-display text-lg font-black tracking-widest whitespace-nowrap">
      <span className="text-safety">{price}</span>
      <span className="text-carbon-500" aria-hidden="true">
        {"$".repeat(4 - price.length)}
      </span>
    </span>
  );
}

export default function FinishLevelsPage() {
  return (
    <>
      <PageHero
        eyebrow="Gypsum Association GA-214 Standard"
        title={
          <>
            Drywall finish levels, <span className="text-safety">explained.</span>
          </>
        }
        intro="“Smooth walls” means different things to different crews. GA-214 defines six levels of finish. We agree on one in writing before we start, so the wall matches your paint and your light."
      />

      <Section labelledBy="sim-title">
        <SectionHeading
          id="sim-title"
          eyebrow="Interactive simulator"
          title="See each level under real light."
          intro="Pick a level, then drag the light toward “raking” — the low, side-on sunlight from a window. Switch to glossy paint and watch what Level 4 can't hide."
        />
        <FinishLevelSimulator />
      </Section>

      <Section tone="light" labelledBy="table-title">
        <SectionHeading id="table-title" light eyebrow="Comparison" title="GA-214 Levels 0 through 5" intro="Relative price compares finishing labor between levels on the same job." />

        {/* Desktop table */}
        <div className="hidden overflow-hidden rounded-2xl border border-carbon-900/10 bg-white md:block">
          <table className="w-full border-collapse text-left text-carbon-900">
            <caption className="sr-only">GA-214 drywall finish levels with definitions, typical uses, and relative price</caption>
            <thead className="bg-carbon-900 text-plaster">
              <tr>
                <th scope="col" className="w-36 px-5 py-4 font-display text-sm tracking-wider uppercase">
                  Photo
                </th>
                <th scope="col" className="px-5 py-4 font-display text-sm tracking-wider uppercase">
                  Level
                </th>
                <th scope="col" className="px-5 py-4 font-display text-sm tracking-wider uppercase">
                  What it includes
                </th>
                <th scope="col" className="px-5 py-4 font-display text-sm tracking-wider uppercase">
                  Where it&apos;s used
                </th>
                <th scope="col" className="px-5 py-4 text-right font-display text-sm tracking-wider uppercase">
                  Price
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-carbon-900/8">
              {finishLevels.map((l) => (
                <tr key={l.level} className={l.level === 5 ? "bg-safety/6" : ""}>
                  <td className="px-5 py-4">
                    <PhotoSlot level={l.level} photo={l.photo} />
                  </td>
                  <th scope="row" className="px-5 py-4 font-display text-xl font-black whitespace-nowrap">
                    {l.title}
                  </th>
                  <td className="px-5 py-4 font-medium">{l.definition}</td>
                  <td className="px-5 py-4 text-carbon-600">{l.whereUsed}</td>
                  <td className="px-5 py-4 text-right">
                    <PriceIndicator price={l.price} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <ul className="grid gap-4 md:hidden">
          {finishLevels.map((l) => (
            <li key={l.level} className="card-light overflow-hidden">
              <div className="flex items-center justify-between gap-3 bg-carbon-900 px-5 py-3 text-plaster">
                <h3 className="font-display text-xl font-black">{l.title}</h3>
                <PriceIndicator price={l.price} />
              </div>
              <div className="flex gap-4 p-5">
                <PhotoSlot level={l.level} photo={l.photo} />
                <div>
                  <p className="font-semibold">{l.definition}</p>
                  <p className="mt-2 text-[15px] text-carbon-600">
                    <span className="font-semibold text-carbon-900">Where it&apos;s used:</span> {l.whereUsed}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section labelledBy="raking-title">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <p className="eyebrow mb-3">Why Level 5</p>
            <h2 id="raking-title" className="text-3xl leading-tight font-black sm:text-4xl">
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

function PhotoSlot({ level, photo }: { level: number; photo: string }) {
  if (photo) {
    return (
      <span className="relative block h-20 w-24 shrink-0 overflow-hidden rounded-lg">
        <Image src={photo} alt={`Wall finished to GA-214 Level ${level}`} fill sizes="96px" className="object-cover" />
      </span>
    );
  }
  return (
    <span className="flex h-20 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-carbon-900/20 bg-plaster-200 text-carbon-500" title="Photo placeholder — add a real photo in company.ts">
      <Camera className="h-5 w-5" aria-hidden="true" />
      <span className="text-[10px] font-bold tracking-wider uppercase">L{level} photo</span>
    </span>
  );
}
