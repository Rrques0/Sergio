import type { Metadata } from "next";
import Link from "next/link";
import { Check, Droplets, Phone } from "lucide-react";
import { company, telHref } from "@/config/company";
import { HowItWorks } from "@/components/site/HowItWorks";
import { Section, SectionHeading } from "@/components/site/Section";

export const metadata: Metadata = {
  title: "Quote Request Received",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ urgent?: string; deposit?: string }> };

export default async function QuoteConfirmedPage({ searchParams }: Props) {
  const { urgent, deposit } = await searchParams;
  const paid = deposit === "paid";

  return (
    <>
      <section className="noise blueprint-grid relative overflow-hidden border-b border-white/8">
        <div className="container-x relative py-14 text-center sm:py-20">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.45)]">
            <Check className="h-11 w-11 text-white" strokeWidth={3} aria-hidden="true" />
          </span>
          <h1 className="mt-6 text-4xl leading-tight font-bold sm:text-6xl">{paid ? "Deposit received — thank you." : "Got it!"}</h1>
          {!paid && <p className="mt-2 font-display text-2xl font-bold text-plaster sm:text-3xl">We&apos;ll call within the hour.</p>}
          <p className="mx-auto mt-4 max-w-xl text-lg text-carbon-200">
            {paid
              ? "Your deposit went through. The construction manager will call to lock in your start date."
              : `A construction manager is reviewing your request now. Expect a call within ${company.promises.callBackWithin} and a written quote within ${company.promises.quoteWithin}.`}
          </p>

          <div className={`mx-auto mt-8 max-w-xl rounded-2xl border p-6 text-left ${urgent ? "border-safety bg-safety/12" : "border-white/10 bg-carbon-800"}`}>
            <div className="flex items-start gap-4">
              <Droplets className="h-8 w-8 shrink-0 text-safety" aria-hidden="true" />
              <div>
                <p className="font-display text-lg font-bold">Urgent water damage?</p>
                <p className="text-carbon-200">Don&apos;t wait for our call. If water is still coming through, call now.</p>
              </div>
            </div>
            <a href={telHref()} className="btn-quote mt-5 w-full text-lg">
              <Phone className="h-5 w-5" aria-hidden="true" /> Call {company.phone.display}
            </a>
          </div>
          <Link href="/" className="mt-8 inline-block font-semibold text-carbon-300 underline underline-offset-4 hover:text-plaster">
            Back to home
          </Link>
        </div>
      </section>
      <Section labelledBy="next-title">
        <SectionHeading id="next-title" eyebrow="What happens next" title="Here's the plan." />
        <HowItWorks />
      </Section>
    </>
  );
}
