import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { services } from "@/config/company";
import { FinalCta } from "@/components/site/FinalCta";
import { HowItWorks } from "@/components/site/HowItWorks";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";
import { serviceIcons } from "@/components/site/ServiceTiles";

export const metadata: Metadata = {
  title: "Drywall Services in Tulsa",
  description: "Drywall repair, hang & finish, texture matching, remodels, new construction, and water-damage restoration subcontracting across the Tulsa metro.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title={
          <>
            Every drywall job, <span className="text-safety">one point of contact.</span>
          </>
        }
        intro="Homeowners, builders, and restoration partners all get the same thing: a call back within 1 hour, a written quote within 24 hours, and a construction manager who owns the result."
      />

      <Section>
        <ul className="grid gap-5 lg:grid-cols-2">
          {services.map((s, i) => {
            const Icon = serviceIcons[s.slug];
            return (
              <Reveal as="li" key={s.slug} delay={(i % 2) * 80} className="card-dark flex flex-col p-7 sm:p-8">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-safety text-carbon-900">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold tracking-[0.18em] text-carbon-300 uppercase">{s.audience}</p>
                    <h2 className="text-2xl font-extrabold">{s.name}</h2>
                  </div>
                </div>
                <p className="mt-4 leading-relaxed text-carbon-200">{s.short}</p>
                <ul className="mt-5 grid gap-2 text-[15px] sm:grid-cols-2 md:text-base">
                  {s.includes.slice(0, 4).map((inc) => (
                    <li key={inc} className="flex gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-safety" aria-hidden="true" />
                      <span className="text-carbon-200">{inc}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap gap-3 pt-2">
                  <Link href={`/services/${s.slug}`} className="btn-call min-h-11 text-[15px]">
                    Details <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link href={s.slug === "new-construction" || s.slug === "water-damage-restoration" ? "/builders#plans" : `/quote?type=${s.type}`} className="btn-quote min-h-11 text-[15px]">
                    {s.slug === "new-construction" || s.slug === "water-damage-restoration" ? "Send Plans / Scope" : "Get a Quote"}
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </Section>

      <Section tone="light" labelledBy="how-title">
        <SectionHeading id="how-title" light eyebrow="How it works" title="Send photos. Get a quote. We finish it clean." />
        <HowItWorks light />
      </Section>

      <FinalCta />
    </>
  );
}
