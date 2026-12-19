import type { Metadata } from "next";
import Link from "next/link";
import { Check, Droplets, ShieldCheck, Wind } from "lucide-react";
import { company, sampleReviews, serviceBySlug, telHref, type WallScene } from "@/config/company";
import { CtaPair } from "@/components/site/CtaButtons";
import { FinalCta } from "@/components/site/FinalCta";
import { TextureZoom } from "@/components/site/TextureZoom";
import { WallIllustration } from "@/components/site/WallIllustration";
import { MuddingHero } from "@/components/three/MuddingHero";
import { Reveal } from "@/components/site/Reveal";
import { ReviewStrip } from "@/components/site/ReviewStrip";
import { Section, SectionHeading } from "@/components/site/Section";

const service = serviceBySlug("drywall-repair")!;

export const metadata: Metadata = {
  title: "Drywall Repair in Tulsa — Holes, Cracks, Water Damage",
  description:
    "Tulsa drywall repair: holes, cracks, water-damaged ceilings, and texture matching. Call back within 1 hour, written quote within 24 hours, dust-controlled and cleaned up daily.",
  alternates: { canonical: "/services/drywall-repair" },
};

const REPAIR_TYPES: { scene: WallScene; title: string; body: string }[] = [
  { scene: "hole", title: "Holes & Water Damage", body: "Doorknob holes, cut-outs, and soft board removed back to sound drywall." },
  { scene: "water-stain", title: "Ceiling Patching", body: "Leak stains and sagging sections replaced and blended." },
  { scene: "knockdown", title: "Texture Matching", body: "Tested on scrap board first, then feathered in." },
  { scene: "orange-peel", title: "Texture Types", body: "Knockdown, orange peel, skip trowel, swirl, smooth." },
];

const PROCESS = [
  { title: "You send photos", body: "Close-up and whole-wall shots. We call you back within 1 hour to ask the right questions." },
  { title: "Written quote within 24 hours", body: "Line-item price, the finish we'll match to, how many visits it needs, and the deposit — in writing." },
  { title: "Protect the room", body: "Floor covering, plastic barriers with zip doors where needed, and HVAC returns covered in the work area." },
  { title: "Repair in coats", body: "Compound needs dry time between coats. We schedule short visits so you know exactly when we're there." },
  { title: "Match and blend", body: "Texture matched and feathered, sanded with dust control, and left ready for primer and paint." },
  { title: "Construction-manager walkthrough", body: "We inspect the repair with you under good light before we call it done." },
];

export default function DrywallRepairPage() {
  return (
    <>
      {/* ─────────── HERO: liquid patch ─────────── */}
      <section className="relative isolate overflow-hidden border-b border-white/8 bg-carbon-800">
        <MuddingHero className="h-[72svh] min-h-[30rem] w-full lg:h-[74svh]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-carbon-900 via-carbon-900/55 to-transparent lg:bg-gradient-to-r lg:from-carbon-900/92 lg:via-carbon-900/40 lg:to-transparent" />
        <div className="absolute inset-x-0 bottom-0 lg:inset-y-0 lg:flex lg:items-center">
          <div className="container-x pb-8 lg:pb-0">
            <div className="max-w-xl">
              <p className="mb-3 text-sm font-semibold text-safety">Drywall Repair · Tulsa Metro</p>
              <h1 className="text-[2.2rem] leading-[1.04] font-bold sm:text-5xl lg:text-6xl">Drywall repair that disappears under paint.</h1>
              <p className="mt-4 hidden max-w-lg text-lg leading-relaxed text-carbon-200 sm:block">{service.intro}</p>
              <CtaPair quoteLabel="Get a Repair Quote" quoteHref={`/quote?type=${service.type}`} className="mt-6" />
              <p className="mt-4 flex items-center gap-2 text-[15px] text-carbon-200">
                <Droplets className="h-5 w-5 text-safety" aria-hidden="true" />
                Active leak or soaked ceiling?{" "}
                <a href={telHref()} className="font-bold text-safety underline underline-offset-4">
                  Call now
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────── REPAIR & TEXTURE CARDS ─────────── */}
      <Section labelledBy="types-title">
        <h2 id="types-title" className="mb-7 text-2xl font-bold sm:text-3xl">
          Drywall Repair &amp; Texture Matching
        </h2>
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {REPAIR_TYPES.map((t, i) => (
            <Reveal as="li" key={t.title} delay={i * 70}>
              <div className="group overflow-hidden rounded-xl border border-white/8 bg-carbon-800">
                <div className="aspect-[4/3] overflow-hidden">
                  <WallIllustration scene={t.scene} className="h-full w-full transition duration-700 group-hover:scale-110" />
                </div>
                <div className="p-4">
                  <h3 className="text-base font-bold sm:text-lg">{t.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-carbon-300 sm:text-[15px]">{t.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>

        <div className="mt-16 grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <Reveal>
            <h2 className="text-2xl font-bold sm:text-3xl">Texture, up close.</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-carbon-200">
              Move over the swatch to zoom in. Knockdown, orange peel, skip trowel or smooth — we test the match on scrap board first, then blend it into your wall so
              the patch doesn&apos;t show.
            </p>
            <Link href="/finish-levels" className="mt-5 inline-flex items-center gap-1.5 font-display font-bold text-safety hover:underline">
              Compare finish levels L0–L5 →
            </Link>
          </Reveal>
          <Reveal delay={100}>
            <TextureZoom scene="knockdown" label="Close-up of a knockdown texture swatch with a zoom lens" className="aspect-[16/9]" />
          </Reveal>
        </div>
      </Section>

      <Section tone="light" labelledBy="dust-title">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <p className="eyebrow mb-3 !text-safety-ink">Dust protection</p>
            <h2 id="dust-title" className="text-3xl leading-tight font-bold sm:text-4xl">
              We treat your house like it&apos;s occupied — because it is.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-carbon-600">
              Drywall dust gets everywhere if nobody plans for it. Protection is part of the quote, not an upgrade.
            </p>
          </Reveal>
          <Reveal delay={100}>
            <ul className="grid gap-3">
              {[
                { icon: ShieldCheck, t: "Floors and furniture covered before any cutting or sanding" },
                { icon: Wind, t: "Plastic barriers and covered HVAC returns in the work area" },
                { icon: Check, t: "Dust-control sanding, then a vacuum-and-wipe clean-up every visit" },
                { icon: Check, t: "Debris bagged and hauled off — not left in your trash can" },
              ].map((row) => (
                <li key={row.t} className="card-light flex items-start gap-4 p-5">
                  <row.icon className="mt-0.5 h-6 w-6 shrink-0 text-safety-ink" aria-hidden="true" />
                  <span className="font-semibold">{row.t}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Section>

      <Section labelledBy="process-title">
        <SectionHeading id="process-title" eyebrow="Transparent process" title="Exactly what happens, in order." intro="No guessing when we'll show up or what's left. Here's every repair, start to finish." />
        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PROCESS.map((p, i) => (
            <Reveal as="li" key={p.title} delay={(i % 3) * 70} className="card-dark relative p-6">
              <span className="font-display text-sm font-bold text-safety">STEP {String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 text-xl font-bold">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-carbon-200 md:text-base">{p.body}</p>
            </Reveal>
          ))}
        </ol>
        <div className="mt-10">
          <CtaPair quoteLabel="Get a Repair Quote" quoteHref={`/quote?type=${service.type}`} />
        </div>
      </Section>

      <Section tone="darker" labelledBy="faq-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <SectionHeading id="faq-title" eyebrow="Questions" title="Straight answers." />
          <div className="space-y-3">
            {service.faqs.map((f) => (
              <details key={f.q} className="group card-dark p-6 open:border-safety/40">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold">
                  {f.q}
                  <span aria-hidden="true" className="text-2xl text-safety transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 leading-relaxed text-carbon-200">{f.a}</p>
              </details>
            ))}
            <details className="group card-dark p-6 open:border-safety/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold">
                Can I see the finish levels you work to?
                <span aria-hidden="true" className="text-2xl text-safety transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 leading-relaxed text-carbon-200">
                Yes — our{" "}
                <Link href="/finish-levels" className="font-semibold text-safety underline underline-offset-4">
                  Finish Levels page
                </Link>{" "}
                walks through GA-214 Levels 0–5 with an interactive lighting demo.
              </p>
            </details>
          </div>
        </div>
      </Section>

      <Section labelledBy="reviews-title">
        <SectionHeading id="reviews-title" eyebrow="Reviews" title="Repair customers" />
        <ReviewStrip reviews={sampleReviews.homeowner} />
      </Section>

      <FinalCta
        title="Get your repair quote in 24 hours."
        body={`Send a few photos. ${company.team[0]?.name ?? "Our construction manager"} or the crew calls you back within ${company.promises.callBackWithin}.`}
      />
    </>
  );
}
