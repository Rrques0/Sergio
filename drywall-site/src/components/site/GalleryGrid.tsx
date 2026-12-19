"use client";

import { useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { gallery, galleryCategories, type GalleryCategory } from "@/config/company";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { GalleryMedia, PlaceholderBadge } from "./GalleryMedia";

type Filter = "All" | GalleryCategory;

/** Featured diagonal split slider, filter chips, then before / after card pairs. Clicking a pair loads it into the slider. */
export function GalleryGrid() {
  const [filter, setFilter] = useState<Filter>("All");
  const [featuredId, setFeaturedId] = useState(gallery[0]?.id ?? "");
  const top = useRef<HTMLDivElement>(null);
  const items = filter === "All" ? gallery : gallery.filter((g) => g.category === filter);
  const filters: Filter[] = ["All", ...galleryCategories];
  const featured = gallery.find((g) => g.id === featuredId) ?? gallery[0];

  return (
    <div>
      {featured && (
        <div ref={top} className="mx-auto max-w-4xl scroll-mt-24">
          <BeforeAfterSlider
            key={featured.id}
            diagonal
            label={featured.title}
            before={<GalleryMedia item={featured} side="before" priority />}
            after={<GalleryMedia item={featured} side="after" />}
            initial={50}
            className="[&>div:first-child]:aspect-[16/9] [&>div:first-child]:shadow-[0_30px_80px_-30px_rgba(255,85,0,0.35)]"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-carbon-300">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-safety" aria-hidden="true" />
              <span className="font-semibold text-plaster">{featured.title}</span> · {featured.city}, OK
            </span>
            {!featured.beforePhoto && <PlaceholderBadge />}
          </div>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Filter projects by job type"
        className="-mx-5 mt-12 mb-8 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0"
        data-lenis-prevent
      >
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-[15px] font-semibold whitespace-nowrap transition ${
              filter === f ? "border-white/25 bg-white/12 text-plaster" : "border-white/10 bg-carbon-800 text-carbon-300 hover:border-white/25 hover:text-plaster"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <ul className="mx-auto grid max-w-5xl gap-x-6 gap-y-10" aria-live="polite">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => {
                setFeaturedId(item.id);
                top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="group grid w-full gap-4 text-left sm:grid-cols-2"
              aria-label={`Compare ${item.title} in the slider`}
            >
              {(["before", "after"] as const).map((side) => (
                <span key={side} className="block overflow-hidden rounded-xl border border-white/8 bg-carbon-800 transition group-hover:border-safety/40">
                  <span className="relative block aspect-[16/10] overflow-hidden">
                    <span className="absolute inset-0 transition duration-700 group-hover:scale-105">
                      <GalleryMedia item={item} side={side} />
                    </span>
                  </span>
                  <span className="block p-4">
                    <span className="block font-display text-lg font-bold capitalize">{side}</span>
                    <span className="mt-1 block text-[15px] text-carbon-300">{side === "before" ? item.title : item.summary}</span>
                  </span>
                </span>
              ))}
            </button>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-carbon-400">
              <span>
                {item.category} · {item.city}, OK
              </span>
              {!item.beforePhoto && <PlaceholderBadge />}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
