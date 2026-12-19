import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, HardHat, Hammer, Layers, Users, CalendarCheck, Wrench } from "lucide-react";
import { CareerForm } from "@/components/forms/CareerForm";
import { Reveal } from "@/components/site/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";
import { FloatingTools } from "@/components/three/FloatingTools";
import type { ApplicantRoleName } from "@/lib/labels";

export const metadata: Metadata = {
  title: "Careers — Drywall Hangers & Finishers in Tulsa",
  description: "Now hiring drywall hangers and finishers in Tulsa. Clear growth ladder from laborer to crew lead. Apply in 60 seconds from your phone.",
  alternates: { canonical: "/careers" },
};

const OPENINGS: { role: ApplicantRoleName; title: string; body: string }[] = [
  { role: "HANGER", title: "Drywall Hanger", body: "Layout, cutting, and hanging board tight and to spec." },
  { role: "FINISHER", title: "Taper & Finisher", body: "Tape, coats, sanding, and texture to the agreed finish level." },
  { role: "CREW_LEAD", title: "Crew Lead", body: "Run the crew on site and own quality with the construction manager." },
  { role: "LABORER", title: "Laborer", body: "No experience needed. Learn the job site and start up the ladder." },
];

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
      <section className="noise relative overflow-hidden border-b border-white/8">
        <div aria-hidden="true" className="pointer-events-none absolute top-1/2 right-[10%] h-[34rem] w-[34rem] -translate-y-1/2 rounded-full bg-safety/12 blur-3xl" />
        <div className="container-x relative grid items-center gap-6 py-10 sm:py-14 lg:grid-cols-[1fr_1.1fr] lg:py-16">
          <div>
            <h1 className="text-[2.2rem] leading-[1.05] font-bold sm:text-5xl lg:text-6xl">We&apos;re Hiring Hangers &amp; Finishers in Tulsa</h1>
            <p className="mt-4 max-w-xl text-lg text-carbon-200">Show up, do clean work, and keep learning. A family-run crew with a construction manager on every job. Apply from your phone in about 60 seconds.</p>
            <a href="#apply" className="btn-quote mt-6">
              Apply Now <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </a>
          </div>
          <FloatingTools className="aspect-[5/4] w-full max-sm:max-h-[22rem] lg:aspect-[6/5]" />
        </div>
      </section>

      <Section labelledBy="openings-title">
        <div className="mx-auto max-w-4xl">
          <h2 id="openings-title" className="text-3xl font-bold sm:text-4xl">
            Active Openings
          </h2>
          <ul className="mt-6 grid gap-3">
            {OPENINGS.map((o) => (
              <li key={o.role}>
                <Link
                  href={`/careers?role=${o.role}#apply`}
                  scroll={false}
                  className="group flex items-center gap-4 rounded-xl border border-white/10 bg-carbon-800 px-5 py-4 transition hover:border-safety/60 hover:bg-carbon-700 focus-visible:border-safety"
                >
                  <span className="flex-1">
                    <span className="block font-display text-lg font-bold">{o.title}</span>
                    <span className="block text-sm text-carbon-300">{o.body}</span>
                  </span>
                  <span className="hidden text-sm font-semibold text-safety sm:inline">Apply</span>
                  <ChevronRight className="h-5 w-5 text-safety transition group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>

          <div id="apply" className="mt-10 scroll-mt-28 rounded-3xl border border-white/10 bg-carbon-800 p-5 sm:p-8">
            <h2 className="text-2xl font-bold sm:text-3xl">Fast application</h2>
            <p className="mt-1 mb-6 text-carbon-300">About 60 seconds. No résumé needed.</p>
            <Suspense fallback={<div className="h-[36rem]" aria-hidden="true" />}>
              <CareerForm />
            </Suspense>
          </div>

          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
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
      </Section>

      <Section tone="light" labelledBy="ladder-title">
        <SectionHeading id="ladder-title" light eyebrow="Growth ladder" title="Laborer → Hanger → Finisher → Crew Lead" />
        <ol className="grid gap-4 md:grid-cols-4">
          {LADDER.map((step, i) => (
            <Reveal as="li" key={step.title} delay={i * 80} className="card-light relative p-6">
              <span className="font-display text-sm font-bold text-safety-ink">STEP {i + 1}</span>
              <step.icon className="mt-3 h-8 w-8 text-carbon-900" aria-hidden="true" />
              <h3 className="mt-3 text-2xl font-bold">{step.title}</h3>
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
