import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Building2, Droplets, Hammer, Home, Layers, SprayCan, type LucideIcon } from "lucide-react";
import { services, type ServiceSlug } from "@/config/company";
import { withBase } from "@/lib/site";
import { Reveal } from "./Reveal";

export const serviceIcons: Record<ServiceSlug, LucideIcon> = {
  "drywall-repair": Hammer,
  "hang-and-finish": Layers,
  "texture-matching": SprayCan,
  "remodels-and-basements": Home,
  "new-construction": Building2,
  "water-damage-restoration": Droplets,
};

export function ServiceTiles() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((s, i) => {
        const Icon = serviceIcons[s.slug];
        return (
          <Reveal as="li" key={s.slug} delay={i * 60}>
            <Link
              href={`/services/${s.slug}`}
              className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/8 bg-carbon-800 p-6 transition duration-300 hover:-translate-y-1 hover:border-safety/50 hover:bg-carbon-700"
            >
              <span aria-hidden="true" className="absolute -top-16 -right-16 h-40 w-40 rounded-full bg-safety/0 blur-2xl transition duration-500 group-hover:bg-safety/20" />
              <span className="mb-4 flex items-start justify-between gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-safety/12 text-safety ring-1 ring-safety/25 transition group-hover:bg-safety group-hover:text-carbon-900">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <ServiceModel slug={s.slug} sizes="220px" className="-mt-2 -mr-2 h-36 w-auto object-contain transition duration-500 group-hover:-translate-y-1 group-hover:scale-105" />
              </span>
              <span className="mb-1 text-xs font-bold tracking-[0.18em] text-carbon-300 uppercase">{s.audience}</span>
              <h3 className="text-xl font-extrabold">{s.name}</h3>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed text-carbon-200 md:text-base">{s.short}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 font-display text-sm font-bold text-safety">
                Learn more <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>
        );
      })}
    </ul>
  );
}

/** A small 3D model of the job, made by pipeline/cards.py. */
export function ServiceModel({ slug, className = "", sizes = "160px" }: { slug: ServiceSlug; className?: string; sizes?: string }) {
  return <Image src={withBase(`/img/cards/${slug}.webp`)} alt="" width={480} height={400} sizes={sizes} className={className} />;
}

/** Compact "kinetic" service cards used on the home page: icon + 3D model + name. */
export function ServiceCards({ className = "" }: { className?: string }) {
  return (
    <>
      {services.map((s, i) => {
        const Icon = serviceIcons[s.slug];
        return (
          <Reveal as="li" key={s.slug} delay={i * 50} className={className}>
            <Link
              href={`/services/${s.slug}`}
              className="group relative flex h-full flex-col justify-between gap-3 overflow-hidden rounded-xl border border-white/8 bg-carbon-800 p-4 transition duration-300 hover:-translate-y-1 hover:border-safety/50 hover:bg-carbon-700 hover:shadow-[0_12px_40px_-12px_rgba(255,85,0,0.45)]"
            >
              <span className="flex items-start justify-between gap-1">
                <Icon className="h-8 w-8 shrink-0 text-safety transition duration-500 group-hover:-rotate-12" strokeWidth={1.6} aria-hidden="true" />
                <ServiceModel slug={s.slug} className="-mt-1 h-22 w-auto min-w-0 object-contain transition duration-500 group-hover:-translate-y-1 group-hover:scale-105 sm:h-28" />
              </span>
              <span className="text-[15px] leading-tight font-semibold text-plaster">{s.name}</span>
            </Link>
          </Reveal>
        );
      })}
    </>
  );
}
