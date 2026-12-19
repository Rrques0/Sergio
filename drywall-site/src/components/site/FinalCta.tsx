import { company } from "@/config/company";
import { CtaPair } from "./CtaButtons";
import { TrustBar } from "./TrustBar";

export function FinalCta({ title = "Send photos. Get a quote in 24 hours.", body }: { title?: string; body?: string }) {
  return (
    <section className="relative overflow-hidden bg-safety text-carbon-900" aria-labelledby="final-cta">
      <div aria-hidden="true" className="absolute inset-0 opacity-[0.12] [background-image:repeating-linear-gradient(135deg,#121417_0_14px,transparent_14px_28px)]" />
      <div className="container-x relative py-16 sm:py-20">
        <div className="rounded-3xl bg-carbon-900 p-8 text-plaster sm:p-12 lg:flex lg:items-center lg:justify-between lg:gap-12">
          <div className="max-w-2xl">
            <h2 id="final-cta" className="text-3xl leading-tight font-black sm:text-4xl lg:text-5xl">
              {title}
            </h2>
            <p className="mt-4 text-lg text-carbon-200">
              {body ?? `A construction manager calls you back within ${company.promises.callBackWithin} and puts a written quote in your hands within ${company.promises.quoteWithin}.`}
            </p>
            <TrustBar className="mt-6" />
          </div>
          <CtaPair className="mt-8 lg:mt-0 lg:flex-col" />
        </div>
      </div>
    </section>
  );
}
