import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { serviceArea } from "@/config/company";
import { FinalCta } from "@/components/site/FinalCta";
import { CtaPair } from "@/components/site/CtaButtons";
import { HouseModel } from "@/components/three/HouseModel";
import { Reveal } from "@/components/site/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";
import { ServiceAreaMap } from "@/components/site/ServiceAreaMap";

export const metadata: Metadata = {
  title: "Service Area — Tulsa Metro Drywall",
  description: "Drywall repair, finishing, remodels, and builder work in Tulsa, Broken Arrow, Bixby, Jenks, Owasso, and Sand Springs, Oklahoma.",
  alternates: { canonical: "/service-area" },
};

export default function ServiceAreaPage() {
  return (
    <>
      <section className="noise relative overflow-hidden border-b border-white/8">
        <div className="container-x relative pt-10 pb-16 sm:pt-14">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <h1 className="text-[2.1rem] leading-[1.06] font-bold sm:text-5xl">Our Service Area — Tulsa Metro Coverage</h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-carbon-200">
              Based in Tulsa and working in {serviceArea.map((c) => c.name).join(", ")}. Same call-back promise and the same construction manager in every city.
            </p>
            <CtaPair className="mt-6 justify-center" quoteLabel="Get a Quote" />
          </div>
          <ServiceAreaMap illustration={<HouseModel className="aspect-[4/3] w-full" />} />
        </div>
      </section>
      <Section tone="darker" labelledBy="cities-title">
        <SectionHeading id="cities-title" eyebrow="City pages" title="Drywall services by city" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {serviceArea.map((c, i) => (
            <Reveal as="li" key={c.slug} delay={(i % 3) * 60}>
              <Link href={`/service-area/${c.slug}`} className="group card-dark flex h-full flex-col p-6 transition hover:border-safety/50">
                <h2 className="text-2xl font-bold">{c.name}</h2>
                <p className="mt-2 flex-1 text-carbon-200">{c.intro}</p>
                <span className="mt-4 inline-flex items-center gap-2 font-display font-bold text-safety">
                  View {c.name} page <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </Section>
      <FinalCta />
    </>
  );
}
