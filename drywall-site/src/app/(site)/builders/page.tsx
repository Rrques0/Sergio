import type { Metadata } from "next";
import { CalendarCheck2, Clock, Download, Upload, FileCheck2, HardHat, PhoneCall, Users, ClipboardList, Camera } from "lucide-react";
import { withBase } from "@/lib/site";
import { company, sampleReviews, telHref } from "@/config/company";
import { BuilderPlanForm } from "@/components/forms/BuilderPlanForm";
import { FinalCta } from "@/components/site/FinalCta";
import { CtaPair } from "@/components/site/CtaButtons";
import { BlueprintSvg } from "@/components/site/BlueprintSvg";
import { ReviewStrip } from "@/components/site/ReviewStrip";
import { BlueprintBuilding } from "@/components/three/BlueprintBuilding";
import { Reveal } from "@/components/site/Reveal";
import { SampleReviews } from "@/components/site/SampleReviews";
import { Section, SectionHeading } from "@/components/site/Section";

export const metadata: Metadata = {
  title: "Drywall Subcontractor for Tulsa Builders, GCs & Restoration Companies",
  description:
    "Send plans for a takeoff-based drywall quote within 24 hours. One construction manager as your point of contact, crew dates confirmed in writing, Certificate of Insurance on request.",
  alternates: { canonical: "/builders" },
};

const TURNAROUND = [
  { icon: PhoneCall, value: company.promises.callBackWithin, label: "to confirm we received your plans or call" },
  { icon: FileCheck2, value: company.promises.quoteWithin, label: "for your quote after we have complete plans" },
  { icon: CalendarCheck2, value: "In writing", label: "crew start dates, confirmed before we commit" },
  { icon: ClipboardList, value: "Included", label: "punch-list visits after the other trades" },
];

export default function BuildersPage() {
  return (
    <>
      {/* ─────────── HERO: blueprint building exploder ─────────── */}
      <section id="bp-hero" className="relative overflow-hidden border-b border-white/8 bg-[#0b1726]">
        <div aria-hidden="true" className="blueprint-grid absolute inset-0 opacity-50" />
        <div aria-hidden="true" className="pointer-events-none absolute top-1/3 left-1/2 h-[28rem] w-[46rem] -translate-x-1/2 rounded-full bg-[#2f6fd0]/15 blur-3xl" />
        <div className="container-x relative pt-10 pb-6 sm:pt-14">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-[2rem] leading-[1.08] font-bold sm:text-5xl">For Tulsa Builders &amp; GCs — Drywall Subcontracting</h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-[#c9d6e3]">
              Send plans, get a takeoff-based quote within {company.promises.quoteWithin}, and deal with one construction manager from hang to final walk.
            </p>
            <CtaPair className="mt-6 justify-center" quoteLabel="Send Us Your Plans" quoteHref="#plans" />
          </div>
          <BlueprintBuilding scrollTarget="#bp-hero" className="mx-auto mt-2 aspect-[16/11] w-full max-w-5xl sm:aspect-[16/8]" />
        </div>
      </section>

      <section aria-labelledby="takeoff-title" className="relative overflow-hidden bg-[#0d1b2d] py-14 sm:py-20">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <h2 id="takeoff-title" className="text-2xl font-bold sm:text-3xl">
              Plans in. Number back in {company.promises.quoteWithin}.
            </h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-[#c9d6e3]">
              Upload PDF blueprints — or photos of printed sheets. We do the takeoff floor by floor, note finish level and texture, and send a written number with the crew
              dates we can commit to.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:items-start">
              <a href="#plans" className="btn-quote">
                <Upload className="h-5 w-5" aria-hidden="true" /> Upload Blueprints (PDF) — Takeoff in {company.promises.quoteWithin}
              </a>
              <a href={withBase(company.coiPath)} download className="btn border border-white/15 bg-[#0b1726] text-plaster hover:border-white/35">
                <Download className="h-5 w-5 text-safety" aria-hidden="true" /> Download COI / Certificate of Insurance (PDF)
              </a>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <BlueprintSvg exploded className="mx-auto w-full max-w-lg" />
          </Reveal>
        </div>
        <div className="container-x mt-12">
          <ReviewStrip reviews={sampleReviews.builder} />
        </div>
      </section>

      <Section labelledBy="contact-title">
        <div className="grid gap-5 lg:grid-cols-3">
          <Reveal className="card-dark p-7 lg:col-span-2">
            <HardHat className="h-9 w-9 text-safety" aria-hidden="true" />
            <h2 id="contact-title" className="mt-4 text-2xl font-bold sm:text-3xl">
              One construction manager. One phone number.
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-carbon-200">
              Don is the construction manager on every job. He reads your plans, writes the number, schedules the crew, and walks the finish with your super. If something on site
              changes, you hear it from him — not from a crew member, and not after the fact.
            </p>
          </Reveal>
          <Reveal delay={100} className="card-dark p-7">
            <Users className="h-9 w-9 text-safety" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-bold">Crew capacity</h2>
            <p className="mt-3 leading-relaxed text-carbon-200">
              A family-run crew of partners who hang and finish themselves. Tell us your schedule up front and we&apos;ll confirm, in writing, the dates we can staff before we
              take the job — no overbooking.
            </p>
          </Reveal>
        </div>
      </Section>

      <section aria-labelledby="turnaround-title" className="relative overflow-hidden bg-navy py-16 sm:py-20">
        <div aria-hidden="true" className="blueprint-grid absolute inset-0 opacity-60" />
        <div className="container-x relative">
          <SectionHeading id="turnaround-title" eyebrow="Turnaround promise" title="Fast numbers. Dates you can build a schedule on." />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TURNAROUND.map((t, i) => (
              <Reveal as="li" key={t.label} delay={i * 70} className="rounded-2xl border border-white/10 bg-navy-800/80 p-6">
                <t.icon className="h-7 w-7 text-safety" aria-hidden="true" />
                <p className="mt-4 font-display text-3xl font-bold">{t.value}</p>
                <p className="mt-1 text-[#c9d6e3]">{t.label}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <Section labelledBy="restoration-title">
        <div className="grid gap-5 md:grid-cols-2">
          <Reveal className="card-dark p-7">
            <Camera className="h-8 w-8 text-safety" aria-hidden="true" />
            <h2 id="restoration-title" className="mt-4 text-2xl font-bold">
              Restoration & insurance rebuilds
            </h2>
            <p className="mt-3 leading-relaxed text-carbon-200">
              After mitigation and dry-out, hand us the rebuild. We quote to your scope, match texture to the unaffected rooms, and send before-and-after photos for your claim file.
            </p>
          </Reveal>
          <Reveal delay={100} className="card-dark p-7">
            <Clock className="h-8 w-8 text-safety" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-bold">Certificate of Insurance</h2>
            <p className="mt-3 leading-relaxed text-carbon-200">
              {company.trustBar[0]}. Download the current certificate below, or call and we&apos;ll have our agent issue one naming you as certificate holder.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={withBase(company.coiPath)} download className="btn-call">
                <Download className="h-5 w-5 text-safety" aria-hidden="true" /> COI (PDF)
              </a>
              <a href={telHref()} className="btn-call">
                <PhoneCall className="h-5 w-5 text-safety" aria-hidden="true" /> {company.phone.display}
              </a>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section tone="darker" id="plans" labelledBy="plans-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
          <div>
            <SectionHeading
              id="plans-title"
              eyebrow="Send us your plans"
              title="Upload plans. Get a number in 24 hours."
              intro="PDF blueprints or photos of printed plans. Include finish level and texture if you know them — if not, we'll recommend one."
            />
            <ul className="space-y-3 text-carbon-200">
              <li>• Plans are stored privately and only seen by our team.</li>
              <li>• Up to 5 files, 30 MB each.</li>
              <li>• Prefer email or a plan room link? Put it in the notes.</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-white/10 bg-carbon-800 p-6 sm:p-8">
            <BuilderPlanForm />
          </div>
        </div>
      </Section>

      <Section labelledBy="builder-reviews">
        <SectionHeading id="builder-reviews" eyebrow="Builder reviews" title="What builders should be able to say." />
        <SampleReviews reviews={sampleReviews.builder} />
      </Section>

      <FinalCta title="Have a job starting soon? Call the construction manager." />
    </>
  );
}
