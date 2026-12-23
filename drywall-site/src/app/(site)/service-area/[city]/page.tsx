import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Building2, Check, Home } from "lucide-react";
import { cityBySlug, company, serviceArea, services } from "@/config/company";
import { CtaPair } from "@/components/site/CtaButtons";
import { FinalCta } from "@/components/site/FinalCta";
import { HowItWorks } from "@/components/site/HowItWorks";
import { JsonLd } from "@/components/site/JsonLd";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";
import { serviceIcons } from "@/components/site/ServiceTiles";
import { siteUrl } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return serviceArea.map((c) => ({ city: c.slug }));
}

type Props = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: slug } = await params;
  const city = cityBySlug(slug);
  if (!city) return {};
  return {
    title: `Drywall Repair & Finishing in ${city.name}, OK`,
    description: `${city.name} drywall repair, texture matching, remodels, and builder drywall. Call back within 1 hour, written quote within 24 hours. Family-run, fully insured.`,
    alternates: { canonical: `/service-area/${city.slug}` },
  };
}

const COMMON_NEEDS = [
  { title: "Leaks and water-stained ceilings", body: "Roof leaks after a storm, a failed supply line, an overflowing tub upstairs — we replace the damaged section and match the ceiling texture." },
  { title: "Settlement and corner cracks", body: "Oklahoma's clay soils shrink and swell with the seasons, and drywall cracks at doors, windows, and corners show it. We re-tape instead of caulking over it." },
  { title: "Holes from everyday life", body: "Doorknobs, furniture, TV mounts, and access cut-outs from plumbers and electricians." },
  { title: "Remodels and basement finishes", body: "Kitchen, bath, and basement projects hung and finished on the remodel's schedule." },
];

export default async function CityPage({ params }: Props) {
  const { city: slug } = await params;
  const city = cityBySlug(slug);
  if (!city) notFound();
  const others = serviceArea.filter((c) => c.slug !== city.slug);
  const residential = services.filter((s) => s.audience === "Homeowners" || s.audience === "Homeowners & Builders");
  const trade = services.filter((s) => s.audience === "Builders & GCs" || s.audience === "Restoration Partners" || s.audience === "Homeowners & Builders");

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Drywall repair and finishing",
          provider: { "@type": "HomeAndConstructionBusiness", name: company.name, url: siteUrl() },
          areaServed: { "@type": "City", name: `${city.name}, OK` },
        }}
      />
      <PageHero
        eyebrow={`Service area · ${city.name}, Oklahoma`}
        title={
          <>
            Drywall repair & finishing in <span className="text-safety">{city.name}.</span>
          </>
        }
        intro={`${city.intro} A construction manager calls you back within ${company.promises.callBackWithin} and sends a written quote within ${company.promises.quoteWithin}.`}
        quoteLabel={`Get a ${city.name} Quote`}
        backdrop={{ src: `/img/map/${city.slug}.webp`, alt: `Night view of the real streets of ${city.name}, Oklahoma` }}
      />

      <Section labelledBy="res-title">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="mb-6 flex items-center gap-3">
              <Home className="h-7 w-7 text-safety" aria-hidden="true" />
              <h2 id="res-title" className="text-2xl font-black sm:text-3xl">
                For {city.name} homeowners
              </h2>
            </div>
            <ul className="space-y-3">
              {residential.map((s) => {
                const Icon = serviceIcons[s.slug];
                return (
                  <li key={s.slug}>
                    <Link href={`/services/${s.slug}`} className="group card-dark flex items-start gap-4 p-5 transition hover:border-safety/50">
                      <Icon className="mt-0.5 h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
                      <span>
                        <span className="block font-display text-lg font-bold">{s.name}</span>
                        <span className="text-carbon-200">{s.short}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <div className="mb-6 flex items-center gap-3">
              <Building2 className="h-7 w-7 text-safety" aria-hidden="true" />
              <h2 className="text-2xl font-black sm:text-3xl">For {city.name} builders & contractors</h2>
            </div>
            <ul className="space-y-3">
              {trade.map((s) => {
                const Icon = serviceIcons[s.slug];
                return (
                  <li key={s.slug}>
                    <Link href={`/services/${s.slug}`} className="group card-dark flex items-start gap-4 p-5 transition hover:border-safety/50">
                      <Icon className="mt-0.5 h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
                      <span>
                        <span className="block font-display text-lg font-bold">{s.name}</span>
                        <span className="text-carbon-200">{s.short}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link href="/builders#plans" className="btn-quote mt-6">
              Send Plans for a Quote <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Section>

      <Section tone="light" labelledBy="needs-title">
        <SectionHeading id="needs-title" light eyebrow={`Common in ${city.name} homes`} title="The repairs we get called for most." />
        <ul className="grid gap-4 md:grid-cols-2">
          {COMMON_NEEDS.map((n, i) => (
            <Reveal as="li" key={n.title} delay={(i % 2) * 70} className="card-light flex gap-4 p-6">
              <Check className="mt-1 h-6 w-6 shrink-0 text-safety-ink" aria-hidden="true" />
              <div>
                <h3 className="text-xl font-extrabold">{n.title}</h3>
                <p className="mt-1 text-carbon-600">{n.body}</p>
              </div>
            </Reveal>
          ))}
        </ul>
        <CtaPair className="mt-10" quoteLabel={`Get a ${city.name} Quote`} />
      </Section>

      <Section labelledBy="how-title">
        <SectionHeading id="how-title" eyebrow="How it works" title={`Quick quote for ${city.name}.`} />
        <HowItWorks />
      </Section>

      <section aria-labelledby="nearby-title" className="border-t border-white/8 bg-carbon-950 py-12">
        <div className="container-x">
          <h2 id="nearby-title" className="mb-5 text-xl font-black">
            Also serving
          </h2>
          <ul className="flex flex-wrap gap-2.5">
            {others.map((c) => (
              <li key={c.slug}>
                <Link href={`/service-area/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-white/12 bg-carbon-800 px-4 font-semibold hover:border-safety hover:text-safety">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <FinalCta title={`${city.name} drywall quote in 24 hours.`} />
    </>
  );
}
