import type { Metadata } from "next";
import { Suspense } from "react";
import { Clock, Droplets, FileCheck2, ShieldCheck } from "lucide-react";
import { company, telHref } from "@/config/company";
import { QuoteForm } from "@/components/forms/QuoteForm";
import { TrustBar } from "@/components/site/TrustBar";

export const metadata: Metadata = {
  title: "Get a Drywall Quote — 24-Hour Turnaround",
  description: "Send photos and get a written drywall quote within 24 hours. A construction manager calls you back within 1 hour. Tulsa, Broken Arrow, Bixby, Jenks, Owasso, Sand Springs.",
  alternates: { canonical: "/quote" },
};

export default function QuotePage() {
  return (
    <section className="noise blueprint-grid relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 right-0 h-[30rem] w-[30rem] rounded-full bg-safety/10 blur-3xl" />
      <div className="container-x relative grid gap-8 py-8 sm:py-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:py-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow mb-3">Get your quote · 24-hour turnaround</p>
          <h1 className="text-[2.1rem] leading-[1.04] font-black sm:text-5xl">
            Send photos. <span className="text-safety">We&apos;ll call within the hour.</span>
          </h1>
          <ul className="mt-6 hidden space-y-4 text-carbon-200 sm:block">
            <li className="flex gap-3">
              <Clock className="h-6 w-6 shrink-0 text-safety" aria-hidden="true" />A construction manager calls you back within {company.promises.callBackWithin}.
            </li>
            <li className="flex gap-3">
              <FileCheck2 className="h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
              Written, line-item quote within {company.promises.quoteWithin}.
            </li>
            <li className="flex gap-3">
              <ShieldCheck className="h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
              Your address and photos stay private — used only to quote your job.
            </li>
          </ul>
          <a href={telHref()} className="mt-5 flex items-center gap-4 rounded-2xl border border-safety/40 bg-safety/10 p-4 transition hover:bg-safety/15 sm:mt-8 sm:p-5">
            <Droplets className="h-8 w-8 shrink-0 text-safety" aria-hidden="true" />
            <span>
              <span className="block font-display font-bold">Active leak or urgent water damage?</span>
              <span className="text-carbon-200">Skip the form — call {company.phone.display}</span>
            </span>
          </a>
          <TrustBar className="mt-6 hidden lg:flex" />
        </div>

        <div className="rounded-3xl border border-white/10 bg-carbon-800 p-5 shadow-2xl sm:p-8">
          <Suspense fallback={<div className="h-[60rem]" aria-hidden="true" />}>
            <QuoteForm />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
