import type { Metadata } from "next";
import { ClipboardList, Eye, Hammer, Layers, SprayCan, Wrench } from "lucide-react";
import { company } from "@/config/company";
import { FinalCta } from "@/components/site/FinalCta";
import { CtaPair } from "@/components/site/CtaButtons";
import { PortraitPlaceholder } from "@/components/site/PortraitPlaceholder";
import { Reveal } from "@/components/site/Reveal";
import { Section, SectionHeading } from "@/components/site/Section";

export const metadata: Metadata = {
  title: "About — Family-Run Drywall Specialists in Tulsa",
  description: "A family-run Tulsa drywall company. Don, construction manager and drywall specialist, works every job alongside his dad and his uncle.",
  alternates: { canonical: "/about" },
};

const TEAM_LABELS = ["Founder", "Dad", "Uncle"];

const COMMITMENTS = [
  { title: "CM Runs Every Job", body: `Call back within ${company.promises.callBackWithin}, written quote within ${company.promises.quoteWithin}.` },
  ...company.coreValues.filter((v) => v.title !== "Fast Quotes"),
];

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
      <section className="noise relative overflow-hidden border-b border-white/8">
        <div className="container-x relative pt-10 pb-16 sm:pt-14">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-[2.1rem] leading-[1.06] font-bold sm:text-5xl">Family-Run Drywall Specialists in Tulsa</h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-carbon-200">Three partners, one family — and a construction manager on every job.</p>
            <CtaPair className="mt-6 justify-center" quoteLabel="Get a Quote" />
          </div>

          <ul className="mx-auto mt-12 grid max-w-5xl gap-5 sm:grid-cols-3">
            {company.team.map((m, i) => (
              <Reveal as="li" key={`${m.relation}-${i}`} delay={i * 80}>
                <article className="group h-full overflow-hidden rounded-xl border border-white/8 bg-carbon-800 transition hover:-translate-y-1 hover:border-safety/40">
                  <PortraitPlaceholder label={`${m.relation} — ${m.name}`} className="aspect-[5/4]" />
                  <div className="relative p-5">
                    <Wrench
                      className="absolute -top-6 right-4 h-11 w-11 rotate-12 rounded-full bg-carbon-900 p-2.5 text-safety ring-1 ring-safety/40 transition duration-500 group-hover:rotate-[-20deg]"
                      aria-hidden="true"
                    />
                    <p className="font-display text-xl font-bold">{TEAM_LABELS[i] ?? m.relation}</p>
                    <p className="text-[15px] text-carbon-200">
                      {m.name} · {m.title}
                    </p>
                    <p className="mt-3 text-[15px] leading-relaxed text-carbon-300">{m.bio}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </ul>

          <Reveal className="mx-auto mt-14 max-w-3xl space-y-5 text-lg leading-relaxed text-carbon-200">
            <p>
              Most drywall complaints aren&apos;t about drywall. They&apos;re about nobody calling back, quotes that take a week, crews that don&apos;t show, and dust in every room
              of the house. So we built the company around one rule: <strong className="text-plaster">a construction manager runs every job.</strong>
            </p>
            <p>
              Don answers every lead within {company.promises.callBackWithin}, delivers quotes within {company.promises.quoteWithin}, and works the walls himself alongside his
              dad and his uncle. When you hire us, you get the family — not a rotating cast of strangers.
            </p>
          </Reveal>

          <div className="mx-auto mt-12 max-w-5xl">
            <h2 className="text-2xl font-bold">Core commitments</h2>
            <ol className="mt-5 grid gap-3 sm:grid-cols-3">
              {COMMITMENTS.map((c, i) => (
                <Reveal as="li" key={c.title} delay={i * 70} className="rounded-lg border border-white/8 bg-carbon-800 px-5 py-4">
                  <p className="font-display font-bold">
                    {i + 1}. {c.title}
                  </p>
                  <p className="mt-1 text-[15px] text-carbon-300">{c.body}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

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
                <h3 className="text-lg font-bold">{t.title}</h3>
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
