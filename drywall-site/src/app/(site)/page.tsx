import Link from "next/link";
import { ArrowRight, Camera, Download, FileCheck2, Sparkles } from "lucide-react";
import { withBase } from "@/lib/site";
import { company, gallery, sampleReviews } from "@/config/company";
import { BeforeAfterSlider } from "@/components/site/BeforeAfterSlider";
import { CtaPair } from "@/components/site/CtaButtons";
import { GalleryMedia, PlaceholderBadge } from "@/components/site/GalleryMedia";
import { Reveal } from "@/components/site/Reveal";
import { ReviewStrip } from "@/components/site/ReviewStrip";
import { ServiceCards } from "@/components/site/ServiceTiles";
import { TrustBar } from "@/components/site/TrustBar";
import { HeroRoom } from "@/components/three/HeroRoom";

const STEPS = [
  { icon: Camera, label: "Upload Photos" },
  { icon: FileCheck2, label: "24-Hr Quote" },
  { icon: Sparkles, label: "Expert Finish" },
];

export default function HomePage() {
  const featured = gallery.find((g) => g.id === "repair-ceiling-leak") ?? gallery[0]!;

  return (
    <>
      {/* ─────────── HERO: scroll-exploding room ─────────── */}
      <section id="hero" className="noise relative overflow-hidden border-b border-white/8">
        <div aria-hidden="true" className="pointer-events-none absolute top-1/4 right-0 h-[36rem] w-[36rem] rounded-full bg-safety/10 blur-3xl" />
        <div className="container-x relative grid items-center gap-4 pt-8 pb-10 sm:pt-12 lg:min-h-[min(calc(100svh-4.5rem),46rem)] lg:grid-cols-[0.95fr_1.05fr] lg:gap-6 lg:py-14">
          <div className="max-w-xl">
            <h1 className="text-[2.6rem] leading-[1.02] font-bold sm:text-6xl lg:text-[4.1rem]">A Construction Manager Runs Every Job.</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-carbon-200">
              Call back within {company.promises.callBackWithin}. Written quote within {company.promises.quoteWithin}. Clean job site, and we show up when we say we will.
            </p>
            <CtaPair className="mt-7" quoteLabel="Get a Quote" />
            <TrustBar className="mt-7" />
          </div>
          <div className="flex justify-center lg:justify-end">
            <HeroRoom scrollTarget="#hero" />
          </div>
        </div>
      </section>

      {/* ─────────── SERVICE CARDS + BEFORE/AFTER ─────────── */}
      <section aria-labelledby="services-title" className="py-14 sm:py-20">
        <div className="container-x">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
            <h2 id="services-title" className="text-2xl font-bold sm:text-3xl">
              Six services. One construction manager.
            </h2>
            <Link href="/services" className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-safety hover:underline">
              All services <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <ServiceCards />
            <li className="col-span-2">
              <Reveal className="h-full">
                <div className="flex h-full flex-col rounded-xl border border-white/8 bg-carbon-800 p-3">
                  <BeforeAfterSlider
                    label={featured.title}
                    before={<GalleryMedia item={featured} side="before" />}
                    after={<GalleryMedia item={featured} side="after" />}
                    initial={52}
                    className="[&>div:first-child]:aspect-[16/9] lg:[&>div:first-child]:aspect-[16/5]"
                  />
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-carbon-300">
                    <span>Drag the bar: before &amp; after · {featured.city}</span>
                    {!featured.beforePhoto && <PlaceholderBadge />}
                  </div>
                </div>
              </Reveal>
            </li>
          </ul>

          {/* 3 steps */}
          <Reveal>
            <Link
              href="/quote"
              className="group mt-12 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center font-display text-lg font-semibold text-plaster sm:text-xl"
              aria-label="How it works: upload photos, get a quote within 24 hours, then an expert finish. Start your quote."
            >
              <span className="text-carbon-300">3 Steps:</span>
              {STEPS.map((s, i) => (
                <span key={s.label} className="inline-flex items-center gap-3">
                  <span className="inline-flex items-center gap-2">
                    <s.icon className="h-5 w-5 text-safety" aria-hidden="true" />
                    {s.label}
                  </span>
                  {i < STEPS.length - 1 && <ArrowRight className="h-5 w-5 text-safety transition group-hover:translate-x-1" aria-hidden="true" />}
                </span>
              ))}
            </Link>
          </Reveal>

          <Reveal className="mt-8">
            <ReviewStrip reviews={sampleReviews.homeowner} />
          </Reveal>
        </div>
      </section>

      {/* ─────────── BUILDER BAND (Deep Contractor Navy) ─────────── */}
      <section aria-labelledby="builders-band" className="relative overflow-hidden bg-navy py-14 sm:py-16">
        <div aria-hidden="true" className="blueprint-grid absolute inset-0 opacity-60" />
        <div className="container-x relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-sm font-semibold text-safety">For builders, GCs &amp; restoration partners</p>
            <h2 id="builders-band" className="text-2xl leading-tight font-bold sm:text-3xl">
              A drywall sub that keeps your schedule — and answers the phone.
            </h2>
            <p className="mt-3 text-[#c9d6e3]">Upload plans for a takeoff-based number within {company.promises.quoteWithin}. One construction manager from hang to final walk.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/builders#plans" className="btn-quote">
              Send Us Your Plans <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <a href={withBase(company.coiPath)} className="btn border border-white/20 bg-navy-800 text-plaster hover:border-white/40" download>
              <Download className="h-5 w-5 text-safety" aria-hidden="true" /> Certificate of Insurance
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
