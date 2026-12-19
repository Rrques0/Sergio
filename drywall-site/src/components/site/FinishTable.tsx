"use client";

import Image from "next/image";
import { Camera } from "lucide-react";
import { finishLevels } from "@/config/company";
import { finishStackStore } from "@/components/three/finishStackStore";

function PriceIndicator({ price }: { price: string }) {
  return (
    <span aria-label={`Relative price: ${price.length} of 4`} className="font-display text-lg font-bold tracking-widest whitespace-nowrap">
      <span className="text-safety">{price}</span>
      <span className="text-carbon-600" aria-hidden="true">
        {"$".repeat(4 - price.length)}
      </span>
    </span>
  );
}

function PhotoSlot({ level, photo }: { level: number; photo: string }) {
  if (photo) {
    return (
      <span className="relative block h-14 w-18 shrink-0 overflow-hidden rounded-md">
        <Image src={photo} alt={`Wall finished to GA-214 Level ${level}`} fill sizes="72px" className="object-cover" />
      </span>
    );
  }
  return (
    <span
      className="flex h-14 w-18 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md border border-dashed border-white/15 bg-carbon-900 text-carbon-400"
      title="Photo placeholder — add a real photo in company.ts"
    >
      <Camera className="h-4 w-4" aria-hidden="true" />
      <span className="text-[9px] font-bold tracking-wider uppercase">L{level} photo</span>
    </span>
  );
}

/** GA-214 rows: level code, exact definition, where used, photo slot, $–$$$$. Hovering a row lifts that panel in the 3D stack. */
export function FinishTable() {
  const hover = (level: number) => ({
    onMouseEnter: () => {
      finishStackStore.hovered = level;
    },
    onMouseLeave: () => {
      finishStackStore.hovered = -1;
    },
    onFocus: () => {
      finishStackStore.hovered = level;
    },
    onBlur: () => {
      finishStackStore.hovered = -1;
    },
  });

  return (
    <div className="overflow-hidden rounded-xl border border-white/8 bg-carbon-800">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">GA-214 drywall finish levels with definitions, typical uses, photo, and relative price</caption>
        <thead className="sr-only md:not-sr-only">
          <tr className="border-b border-white/8 text-xs tracking-wider text-carbon-300 uppercase">
            <th scope="col" className="w-14 px-4 py-3 font-semibold">
              Level
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              What it includes
            </th>
            <th scope="col" className="hidden px-4 py-3 font-semibold lg:table-cell">
              Where it&apos;s used
            </th>
            <th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">
              Photo
            </th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">
              Price
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/6">
          {finishLevels.map((l) => (
            <tr key={l.level} tabIndex={0} className="transition-colors outline-none hover:bg-white/4 focus-visible:bg-white/6" {...hover(l.level)}>
              <th scope="row" className="px-4 py-3.5 align-top font-display text-base font-bold whitespace-nowrap text-carbon-200">
                L{l.level}
              </th>
              <td className="px-4 py-3.5 align-top">
                <p className="font-semibold text-plaster">{l.definition}</p>
                <p className="mt-1 text-sm text-carbon-300 lg:hidden">{l.whereUsed}</p>
              </td>
              <td className="hidden px-4 py-3.5 align-top text-[15px] text-carbon-300 lg:table-cell">{l.whereUsed}</td>
              <td className="hidden px-4 py-3 md:table-cell">
                <PhotoSlot level={l.level} photo={l.photo} />
              </td>
              <td className="px-4 py-3.5 text-right align-top">
                <PriceIndicator price={l.price} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
