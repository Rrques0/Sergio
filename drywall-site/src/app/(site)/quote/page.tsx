import type { Metadata } from "next";
import { Suspense } from "react";
import { Clock, Droplets, FileCheck2, ShieldCheck } from "lucide-react";
import { company, telHref } from "@/config/company";
import { QuoteForm } from "@/components/forms/QuoteForm";
import { TrustBar } from "@/components/site/TrustBar";
import { DamagedWall } from "@/components/three/DamagedWall";

export const metadata: Metadata = {
  title: "Get a Drywall Quote — 24-Hour Turnaround",
  description: "Send photos and get a written drywall quote within 24 hours. A construction manager calls you back within 1 hour. Tulsa, Broken Arrow, Bixby, Jenks, Owasso, Sand Springs.",
  alternates: { canonical: "/quote" },
};

export default function QuotePage() {
  return (
    <section className="noise blueprint-grid relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[30rem] w-[40rem] -translate-x-1/2 rounded-full bg-safety/10 blur-3xl" />
      <div className="container-x relative py-8 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-[1.85rem] leading-[1.1] font-bold sm:text-4xl lg:text-[2.6rem]">
            Get Your Quote <span className="text-safety">
              <span className="whitespace-nowrap">(24-Hour</span> Turnaround)
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-carbon-200 sm:text-lg">
            Send a few photos. A construction manager calls you back within {company.promises.callBackWithin} and you get a written quote within {company.promises.quoteWithin}.
          </p>
          <a
            href={telHref()}
            className="mx-auto mt-5 flex max-w-xl items-center gap-3 rounded-2xl border border-safety/40 bg-safety/10 p-3 text-left transition hover:bg-safety/15 sm:p-4"
          >
            <Droplets className="h-7 w-7 shrink-0 text-safety" aria-hidden="true" />
            <span>
              <span className="block font-display font-bold">Active leak or urgent water damage?</span>
              <span className="text-carbon-200">Skip the form — call {company.phone.display}</span>
            </span>
          </a>
        </div>

        <div className="mx-auto mt-8 max-w-4xl rounded-3xl border border-white/10 bg-carbon-800/95 p-5 shadow-2xl shadow-black/40 sm:p-8">
          <Suspense fallback={<div className="h-[60rem]" aria-hidden="true" />}>
            <QuoteForm
              aside={
                <div className="relative hidden overflow-hidden rounded-2xl border-2 border-dashed border-white/15 bg-[radial-gradient(circle_at_50%_45%,rgba(255,85,0,0.16),transparent_65%)] md:mt-7 md:block">
                  <DamagedWall className="h-full min-h-60 w-full" />
                  <span className="pointer-events-none absolute bottom-2 left-3 text-xs font-semibold tracking-wide text-carbon-300 uppercase">Close-up + whole wall = faster quote</span>
                </div>
              }
            />
          </Suspense>
        </div>

        <ul className="mx-auto mt-8 grid max-w-4xl gap-4 text-carbon-200 sm:grid-cols-3">
          <li className="flex gap-3">
            <Clock className="h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
            Call back within {company.promises.callBackWithin}.
          </li>
          <li className="flex gap-3">
            <FileCheck2 className="h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
            Written, line-item quote within {company.promises.quoteWithin}.
          </li>
          <li className="flex gap-3">
            <ShieldCheck className="h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
            Your address and photos stay private.
          </li>
        </ul>
        <TrustBar className="mt-6 justify-center" />
      </div>
    </section>
  );
}
