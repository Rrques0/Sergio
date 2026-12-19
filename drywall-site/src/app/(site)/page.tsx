import Link from "next/link";
import { ArrowRight, Clock, FileCheck2, HardHat, MapPinned, Download } from "lucide-react";
import { company, gallery, sampleReviews } from "@/config/company";
import { BeforeAfterSlider } from "@/components/site/BeforeAfterSlider";
import { CtaPair } from "@/components/site/CtaButtons";
import { FinalCta } from "@/components/site/FinalCta";
import { GalleryMedia, PlaceholderBadge } from "@/components/site/GalleryMedia";
import { HowItWorks } from "@/components/site/HowItWorks";
import { Reveal } from "@/components/site/Reveal";
import { SampleReviews } from "@/components/site/SampleReviews";
import { Section, SectionHeading } from "@/components/site/Section";
import { ServiceAreaStrip } from "@/components/site/ServiceAreaStrip";
import { ServiceTiles } from "@/components/site/ServiceTiles";
import { TrustBar } from "@/components/site/TrustBar";
import { HeroWall } from "@/components/three/HeroWall";

const PROMISES = [
  { icon: Clock, value: company.promises.callBackWithin, label: "Call back on every lead" },
  { icon: FileCheck2, value: company.promises.quoteWithin, label: "Written quote" },
  { icon: HardHat, value: "1", label: "Construction manager on every job" },
  { icon: MapPinned, value: "6", label: "Tulsa metro cities served" },
];

export default function HomePage() {
  const featured = gallery.find((g) => g.id === "repair-ceiling-leak") ?? gallery[0]!;

  return (
    <>
      {/* ─────────── HERO ─────────── */}
      <section id="hero" className="noise blueprint-grid relative overflow-hidden border-b border-white/8">
        <div aria-hidden="true" className="pointer-events-none absolute top-1/3 -left-40 h-[32rem] w-[32rem] rounded-full bg-safety/8 blur-3xl" />
        <div className="container-x relative grid items-center gap-6 pt-8 pb-12 sm:pt-14 lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:py-16">
          <div className="max-w-2xl">
            <p className="eyebrow mb-4 flex items-center gap-2">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-safety" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-safety" />
              </span>
              Family-run drywall · Tulsa, OK
            </p>
            <h1 className="text-[2.55rem] leading-[0.98] font-black sm:text-6xl lg:text-7xl">
              A Construction Manager <span className="text-safety">Runs Every Job.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-carbon-200 sm:text-xl">
              Call back within {company.promises.callBackWithin}. Written quote within {company.promises.quoteWithin}. Clean job site, and we show up when we say we will.
            </p>
            <CtaPair className="mt-7" quoteLabel="Get a Quote" />
            <TrustBar className="mt-7" />
          </div>
          <div className="flex justify-center lg:justify-end">
            <HeroWall scrollTarget="#hero" />
          </div>
        </div>
      </section>

      {/* ─────────── PROMISE STRIP ─────────── */}
      <section aria-label="Our promises" className="border-b border-white/8 bg-carbon-950">
        <ul className="container-x grid grid-cols-2 divide-white/8 lg:grid-cols-4 lg:divide-x">
          {PROMISES.map((p) => (
            <li key={p.label} className="flex items-center gap-4 py-6 lg:justify-center lg:px-4">
              <p.icon className="h-7 w-7 shrink-0 text-safety" aria-hidden="true" />
              <div>
                <p className="font-display text-2xl font-black sm:text-3xl">{p.value}</p>
                <p className="text-sm text-carbon-300">{p.label}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ─────────── SERVICES ─────────── */}
      <Section labelledBy="services-title">
        <SectionHeading
          id="services-title"
          eyebrow="What we do"
          title="Six services. One person accountable."
          intro="Whether it's a doorknob hole or a 40-home subdivision, the same construction manager answers your call, writes your quote, and signs off on the finish."
        />
        <ServiceTiles />
      </Section>

      {/* ─────────── BEFORE / AFTER ─────────── */}
      <Section tone="light" labelledBy="ba-title">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
          <Reveal>
            <SectionHeading
              id="ba-title"
              light
              eyebrow="Drag to compare"
              title="You shouldn't be able to find the patch."
              intro="Cut out, re-board, tape, three coats, texture-matched. Slide the bar to see what a finished repair looks like."
            />
            <Link href="/gallery" className="btn-ghost-dark">
              See the project gallery <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </Reveal>
          <Reveal delay={120}>
            <BeforeAfterSlider
              label={featured.title}
              before={<GalleryMedia item={featured} side="before" />}
              after={<GalleryMedia item={featured} side="after" />}
              initial={55}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-carbon-600">
              <span>
                {featured.title} · {featured.city}
              </span>
              {!featured.beforePhoto && <PlaceholderBadge />}
            </div>
          </Reveal>
        </div>
      </Section>

      {/* ─────────── HOW IT WORKS ─────────── */}
      <Section labelledBy="how-title">
        <SectionHeading id="how-title" eyebrow="How it works" title="Three steps. No chasing us down." />
        <HowItWorks />
        <div className="mt-10">
          <CtaPair quoteLabel="Start with photos" />
        </div>
      </Section>

      {/* ─────────── BUILDER BAND (Deep Contractor Navy) ─────────── */}
      <section aria-labelledby="builders-band" className="relative overflow-hidden bg-navy py-16 sm:py-20">
        <div aria-hidden="true" className="blueprint-grid absolute inset-0 opacity-60" />
        <div className="container-x relative grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
          <Reveal>
            <p className="eyebrow mb-3">For builders, GCs & restoration partners</p>
            <h2 id="builders-band" className="text-3xl leading-tight font-black sm:text-4xl lg:text-5xl">
              A drywall sub that keeps your schedule — and answers the phone.
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-[#c9d6e3]">
              Upload plans for a takeoff-based quote within {company.promises.quoteWithin}. One construction manager from hang to final walk. Certificate of Insurance on
              request.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/builders#plans" className="btn-quote">
                Send Us Your Plans <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <a href={company.coiPath} className="btn border border-white/20 bg-navy-800 text-plaster hover:border-white/40" download>
                <Download className="h-5 w-5 text-safety" aria-hidden="true" /> Certificate of Insurance
              </a>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <ul className="grid gap-3">
              {["Plan takeoffs from PDF blueprints", "Crew dates confirmed in writing", "Punch-list visits after other trades", "Photo documentation for restoration files"].map((t) => (
                <li key={t} className="flex items-center gap-3 rounded-xl border border-white/10 bg-navy-800/80 px-5 py-4 font-semibold">
                  <span className="h-2 w-2 rounded-full bg-safety" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ─────────── REVIEWS ─────────── */}
      <Section labelledBy="reviews-title">
        <SectionHeading id="reviews-title" eyebrow="Reviews" title="What we want every customer to say." intro="These are sample cards. They get replaced with real Google reviews as jobs are completed." />
        <SampleReviews reviews={sampleReviews.homeowner} />
      </Section>

      {/* ─────────── SERVICE AREA STRIP ─────────── */}
      <section aria-labelledby="area-title" className="border-y border-white/8 bg-carbon-950 py-12">
        <div className="container-x flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="eyebrow mb-2">Service area</p>
            <h2 id="area-title" className="text-2xl font-black sm:text-3xl">
              Serving the Tulsa metro.
            </h2>
          </div>
          <ServiceAreaStrip />
        </div>
      </section>

      <FinalCta />
    </>
  );
}
