"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { NightMap } from "@/components/map/NightMap";
import { serviceArea } from "@/config/company";
import { withBase } from "@/lib/site";

/** Service-area map with the picked city's story under it. */
export function ServiceAreaMap({ initial = "broken-arrow" }: { initial?: string }) {
  const [active, setActive] = useState(initial);
  const city = serviceArea.find((c) => c.slug === active) ?? serviceArea[0]!;
  return (
    <>
      <NightMap active={active} onSelect={setActive} className="mx-auto max-w-[1600px]" />
      <div className="container-x mt-10 grid items-center gap-8 sm:mt-12 lg:grid-cols-2">
        <div aria-live="polite">
          <h2 className="text-2xl font-bold sm:text-3xl lg:text-4xl">{city.name} Drywall Services</h2>
          <p className="mt-3 max-w-xl text-lg leading-relaxed text-carbon-200">{city.intro}</p>
          <Link href={`/service-area/${city.slug}`} className="btn-quote mt-6">
            Drywall in {city.name} <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
        <Image src={withBase("/img/props/house.webp")} alt="3D rendering of a two-story family home on a green lot" width={900} height={555} sizes="(min-width: 1024px) 50vw, 100vw" className="mx-auto w-full max-w-2xl" />
      </div>
    </>
  );
}
