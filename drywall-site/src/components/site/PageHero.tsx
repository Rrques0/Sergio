import type { ReactNode } from "react";
import { CtaPair } from "./CtaButtons";

/** Standard inner-page hero. Headline + both CTAs fit in the first mobile screen. */
export function PageHero({
  eyebrow,
  title,
  intro,
  quoteLabel,
  quoteHref,
  aside,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  intro: ReactNode;
  quoteLabel?: string;
  quoteHref?: string;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="noise blueprint-grid relative overflow-hidden border-b border-white/8 bg-carbon-900">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-safety/10 blur-3xl" />
      <div className={`container-x relative grid gap-10 py-10 sm:py-16 lg:py-20 ${aside ? "lg:grid-cols-[1.1fr_0.9fr] lg:items-center" : ""}`}>
        <div className="max-w-3xl">
          <p className="eyebrow mb-3">{eyebrow}</p>
          <h1 className="text-[2.1rem] leading-[1.04] font-black sm:text-5xl lg:text-6xl">{title}</h1>
          <div className="mt-4 max-w-2xl text-lg leading-relaxed text-carbon-200 sm:mt-5">{intro}</div>
          <CtaPair quoteLabel={quoteLabel} quoteHref={quoteHref} className="mt-6 sm:mt-8" />
          {children}
        </div>
        {aside && <div className="relative">{aside}</div>}
      </div>
    </section>
  );
}
