import type { ReactNode } from "react";
import Image from "next/image";
import { withBase } from "@/lib/site";
import { CtaPair } from "./CtaButtons";

/** Standard inner-page hero. Headline + both CTAs fit in the first mobile screen. */
export function PageHero({
  eyebrow,
  title,
  intro,
  quoteLabel,
  quoteHref,
  aside,
  backdrop,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  intro: ReactNode;
  quoteLabel?: string;
  quoteHref?: string;
  aside?: ReactNode;
  /** Picture behind the text, fading out toward it. */
  backdrop?: { src: string; alt: string };
  children?: ReactNode;
}) {
  return (
    <section className="noise blueprint-grid relative overflow-hidden border-b border-white/8 bg-carbon-900">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-safety/10 blur-3xl" />
      {backdrop && (
        <div className="absolute inset-0">
          <Image src={withBase(backdrop.src)} alt={backdrop.alt} fill priority sizes="100vw" className="object-cover object-[70%_50%]" />
          <div className="absolute inset-0 max-sm:bg-carbon-900/65 sm:bg-gradient-to-r sm:from-carbon-900 sm:from-15% sm:via-carbon-900/70 sm:via-50% sm:to-transparent" />
        </div>
      )}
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
