import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { sampleReviews, serviceBySlug, services } from "@/config/company";
import { CtaPair } from "@/components/site/CtaButtons";
import { FinalCta } from "@/components/site/FinalCta";
import { HowItWorks } from "@/components/site/HowItWorks";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { SampleReviews } from "@/components/site/SampleReviews";
import { Section, SectionHeading } from "@/components/site/Section";

export const dynamicParams = false;

export function generateStaticParams() {
  // Drywall Repair has its own hand-built page.
  return services.filter((s) => s.slug !== "drywall-repair").map((s) => ({ slug: s.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = serviceBySlug(slug);
  if (!s) return {};
  return { title: `${s.name} in Tulsa`, description: s.short, alternates: { canonical: `/services/${s.slug}` } };
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const s = serviceBySlug(slug);
  if (!s) notFound();
  const forTrade = s.slug === "new-construction" || s.slug === "water-damage-restoration";
  const quoteHref = forTrade ? "/builders#plans" : `/quote?type=${s.type}`;
  const quoteLabel = forTrade ? "Send Plans / Scope" : "Get a Quote";

  return (
    <>
      <PageHero eyebrow={`${s.name} · ${s.audience}`} title={s.headline} intro={s.intro} quoteHref={quoteHref} quoteLabel={quoteLabel} />

      <Section labelledBy="includes-title">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <div>
            <SectionHeading id="includes-title" eyebrow="What's included" title={`${s.name}, done right.`} />
            <ul className="grid gap-3 sm:grid-cols-2">
              {s.includes.map((inc, i) => (
                <Reveal as="li" key={inc} delay={(i % 2) * 60} className="card-dark flex gap-3 p-5">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-safety" aria-hidden="true" />
                  <span>{inc}</span>
                </Reveal>
              ))}
            </ul>
          </div>
          <aside className="h-fit rounded-3xl border border-safety/30 bg-carbon-800 p-7">
            <h2 className="text-xl font-extrabold">A good fit for</h2>
            <ul className="mt-4 space-y-3">
              {s.goodFit.map((g) => (
                <li key={g} className="flex gap-3 text-carbon-200">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-safety" aria-hidden="true" />
                  {g}
                </li>
              ))}
            </ul>
            <Link href="/finish-levels" className="mt-6 inline-flex items-center gap-2 font-display font-bold text-safety">
              Compare GA-214 finish levels <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </Section>

      <Section tone="light" labelledBy="how-title">
        <SectionHeading id="how-title" light eyebrow="How it works" title="Three steps." />
        <HowItWorks light />
      </Section>

      <Section tone="darker" labelledBy="faq-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <SectionHeading id="faq-title" eyebrow="Questions" title="Straight answers." />
          <div className="space-y-3">
            {s.faqs.map((f) => (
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
            <CtaPair quoteHref={quoteHref} quoteLabel={quoteLabel} className="pt-4" />
          </div>
        </div>
      </Section>

      <Section labelledBy="reviews-title">
        <SectionHeading id="reviews-title" eyebrow="Reviews" title={forTrade ? "Builder & partner reviews" : "Customer reviews"} />
        <SampleReviews reviews={forTrade ? sampleReviews.builder : sampleReviews.homeowner} />
      </Section>

      <FinalCta />
    </>
  );
}
