import type { Metadata } from "next";
import { ChevronRight, HardHat, Hammer, Layers, Users, CalendarCheck, Wrench } from "lucide-react";
import { CareerForm } from "@/components/forms/CareerForm";
import { CtaPair } from "@/components/site/CtaButtons";
import { Reveal } from "@/components/site/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";

export const metadata: Metadata = {
  title: "Careers — Drywall Hangers & Finishers in Tulsa",
  description: "Now hiring drywall hangers and finishers in Tulsa. Clear growth ladder from laborer to crew lead. Apply in 60 seconds from your phone.",
  alternates: { canonical: "/careers" },
};

const LADDER = [
  { icon: Wrench, title: "Laborer", body: "Learn the job site: protection, material handling, clean-up, and scrapping." },
  { icon: Hammer, title: "Hanger", body: "Layout, cutting, and hanging board tight and to spec." },
  { icon: Layers, title: "Finisher", body: "Tape, coats, sanding, and texture to the agreed finish level." },
  { icon: HardHat, title: "Crew Lead", body: "Run the crew on site, keep the schedule, and own quality with the construction manager." },
];

const WHY = [
  { icon: Users, title: "Family-run crew", body: "Work directly with the owners, not a middleman." },
  { icon: CalendarCheck, title: "Organized jobs", body: "A construction manager plans every job, so you show up to a plan." },
  { icon: ChevronRight, title: "A real ladder", body: "Learn the next skill and move up — the path is written down." },
];

export default function CareersPage() {
  return (
    <>
      <section className="noise blueprint-grid relative overflow-hidden border-b border-white/8">
        <div className="container-x relative grid gap-10 py-10 sm:py-16 lg:grid-cols-[1fr_1fr] lg:items-start lg:py-20">
          <div>
            <p className="eyebrow mb-3">Careers · Tulsa crew</p>
            <h1 className="text-[2.1rem] leading-[1.04] font-black sm:text-5xl lg:text-6xl">
              We&apos;re hiring <span className="text-safety">hangers & finishers.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-carbon-200">Show up, do clean work, and keep learning. Apply from your phone in about 60 seconds.</p>
            <CtaPair className="mt-6 lg:hidden" quoteLabel="Apply Now" quoteHref="#apply" />
            <ul className="mt-8 grid gap-3">
              {WHY.map((w) => (
                <li key={w.title} className="card-dark flex items-start gap-4 p-5">
                  <w.icon className="mt-0.5 h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
                  <div>
                    <p className="font-display font-bold">{w.title}</p>
                    <p className="text-carbon-200">{w.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div id="apply" className="rounded-3xl border border-white/10 bg-carbon-800 p-5 sm:p-8">
            <h2 className="mb-5 text-2xl font-black">60-second application</h2>
            <CareerForm />
          </div>
        </div>
      </section>

      <Section tone="light" labelledBy="ladder-title">
        <SectionHeading id="ladder-title" light eyebrow="Growth ladder" title="Laborer → Hanger → Finisher → Crew Lead" />
        <ol className="grid gap-4 md:grid-cols-4">
          {LADDER.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 80} className="card-light relative p-6">
              <span className="font-display text-sm font-black text-safety-ink">STEP {i + 1}</span>
              <step.icon className="mt-3 h-8 w-8 text-carbon-900" aria-hidden="true" />
              <h3 className="mt-3 text-2xl font-black">{step.title}</h3>
              <p className="mt-2 text-carbon-600">{step.body}</p>
              {i < LADDER.length - 1 && (
                <ChevronRight aria-hidden="true" className="absolute top-1/2 -right-4 z-10 hidden h-8 w-8 -translate-y-1/2 rounded-full bg-safety p-1 text-carbon-900 md:block" />
              )}
            </Reveal>
          ))}
        </ol>
      </Section>
    </>
  );
}
