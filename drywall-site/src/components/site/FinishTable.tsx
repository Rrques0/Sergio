"use client";

import Image from "next/image";
import { finishLevels } from "@/config/company";
import { withBase } from "@/lib/site";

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

function Picture({ level, photo }: { level: number; photo: string }) {
  return (
    <span className="relative block h-14 w-20 shrink-0 overflow-hidden rounded-md">
      <Image src={photo || withBase(`/img/levels/look${level}.webp`)} alt={photo ? `Wall finished to GA-214 Level ${level}` : `3D rendering: close-up of a Level ${level} joint before paint`} fill sizes="80px" className="object-cover" />
    </span>
  );
}

/** GA-214 rows: level code, exact definition, where used, photo slot, $–$$$$. Pointing at a row pulls that board out of the wall above. */
export function FinishTable({ active, onActive }: { active: number; onActive: (level: number) => void }) {
  const hover = (level: number) => ({
    onMouseEnter: () => onActive(level),
    onMouseLeave: () => onActive(-1),
    onFocus: () => onActive(level),
    onBlur: () => onActive(-1),
  });

  return (
    <div className="overflow-hidden rounded-xl border border-white/8 bg-carbon-800">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">GA-214 drywall finish levels with definitions, typical uses, a picture, and relative price</caption>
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
              Look
            </th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">
              Price
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/6">
          {finishLevels.map((l) => (
            <tr key={l.level} tabIndex={0} className={`transition-colors outline-none focus-visible:bg-white/6 ${active === l.level ? "bg-white/6" : "hover:bg-white/4"}`} {...hover(l.level)}>
              <th scope="row" className={`px-4 py-3.5 align-top font-display text-base font-bold whitespace-nowrap transition-colors ${active === l.level ? "text-safety" : "text-carbon-200"}`}>
                L{l.level}
              </th>
              <td className="px-4 py-3.5 align-top">
                <p className="font-semibold text-plaster">{l.definition}</p>
                <p className="mt-1 text-sm text-carbon-300 lg:hidden">{l.whereUsed}</p>
              </td>
              <td className="hidden px-4 py-3.5 align-top text-[15px] text-carbon-300 lg:table-cell">{l.whereUsed}</td>
              <td className="hidden px-4 py-3 md:table-cell">
                <Picture level={l.level} photo={l.photo} />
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
