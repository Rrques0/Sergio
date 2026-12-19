import type { Metadata } from "next";
import { ClipboardList, Hammer, Layers, SprayCan, UserRound, Eye, Zap, Sparkles, CalendarCheck } from "lucide-react";
import { company } from "@/config/company";
import { FinalCta } from "@/components/site/FinalCta";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";

export const metadata: Metadata = {
  title: "About — Family-Run Drywall Specialists in Tulsa",
  description: "A family-run Tulsa drywall company. Don, construction manager and drywall specialist, works every job alongside his dad and his uncle.",
  alternates: { canonical: "/about" },
};

const VALUE_ICONS = [Zap, Sparkles, CalendarCheck];

const JOB_TIMELINE = [
  { icon: ClipboardList, title: "Walk & quote", body: "Don walks the job, measures, and writes the quote." },
  { icon: Hammer, title: "Hang", body: "Board hung tight, screwed to spec, layout planned to limit seams." },
  { icon: Layers, title: "Tape & finish", body: "Coats to the agreed GA-214 level, with dry time between." },
  { icon: SprayCan, title: "Texture", body: "Matched to the room or your choice of finish." },
  { icon: Eye, title: "Walkthrough", body: "Don inspects it with you under good light before we call it done." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title={
          <>
            Family-run drywall specialists <span className="text-safety">in Tulsa.</span>
          </>
        }
        intro="We're a family business: Don, his dad, and his uncle. Don runs every job as its construction manager — the person who calls you back, writes your quote, and signs off on the finish."
      />

      <Section labelledBy="story-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
          <SectionHeading id="story-title" eyebrow="Our story" title="Built around one simple rule." />
          <Reveal className="space-y-5 text-lg leading-relaxed text-carbon-200">
            <p>
              Most drywall complaints aren&apos;t about drywall. They&apos;re about nobody calling back, quotes that take a week, crews that don&apos;t show, and dust in every room
              of the house.
            </p>
            <p>
              So we built the company around one rule: <strong className="text-plaster">a construction manager runs every job.</strong> Don answers every lead within{" "}
              {company.promises.callBackWithin}, delivers quotes within {company.promises.quoteWithin}, keeps the job site clean, and shows up when promised.
            </p>
            <p>He works the walls himself as a drywall specialist, alongside his dad and his uncle. When you hire us, you get the family — not a rotating cast of strangers.</p>
          </Reveal>
        </div>
      </Section>

      <Section tone="light" labelledBy="team-title">
        <SectionHeading id="team-title" light eyebrow="The partners" title="Who shows up at your house." />
        <ul className="grid gap-5 md:grid-cols-3">
          {company.team.map((m, i) => (
            <Reveal as="li" key={`${m.title}-${i}`} delay={i * 80} className="card-light overflow-hidden">
              <div className="relative flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-plaster-300 to-plaster-200" title="Photo placeholder — add a real team photo">
                <UserRound className="h-20 w-20 text-carbon-400" aria-hidden="true" />
                <span className="absolute bottom-3 left-3 rounded-full border border-dashed border-carbon-900/25 bg-white/70 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-carbon-600 uppercase">
                  Photo placeholder
                </span>
              </div>
              <div className="p-6">
                <p className="text-xs font-bold tracking-[0.18em] text-safety-ink uppercase">{m.relation}</p>
                <h3 className="mt-1 text-2xl font-black">
                  {m.name} <span className="text-carbon-500">— {m.title}</span>
                </h3>
                <p className="mt-3 leading-relaxed text-carbon-600">{m.bio}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section labelledBy="values-title">
        <SectionHeading id="values-title" eyebrow="Core values" title="Three promises we keep on every job." />
        <ul className="grid gap-4 md:grid-cols-3">
          {company.coreValues.map((v, i) => {
            const Icon = VALUE_ICONS[i] ?? Zap;
            return (
              <Reveal as="li" key={v.title} delay={i * 80} className="card-dark p-7">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-safety text-carbon-900">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-2xl font-black">{v.title}</h3>
                <p className="mt-2 leading-relaxed text-carbon-200">{v.body}</p>
              </Reveal>
            );
          })}
        </ul>
      </Section>

      <Section tone="darker" labelledBy="timeline-title">
        <SectionHeading id="timeline-title" eyebrow="How a job runs" title="From first walk to final walkthrough." />
        <ol className="relative grid gap-4 md:grid-cols-5">
          <span aria-hidden="true" className="absolute top-7 right-[10%] left-[10%] hidden h-px bg-gradient-to-r from-safety/0 via-safety/60 to-safety/0 md:block" />
          {JOB_TIMELINE.map((t, i) => (
            <Reveal as="li" key={t.title} delay={i * 70} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
              <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-safety/40 bg-carbon-800 text-safety">
                <t.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-extrabold">{t.title}</h3>
                <p className="mt-1 text-[15px] text-carbon-200 md:text-base">{t.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </Section>

      <FinalCta title="Meet the family on your next job." />
    </>
  );
}
