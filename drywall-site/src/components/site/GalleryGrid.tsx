"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { gallery, galleryCategories, type GalleryCategory } from "@/config/company";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { GalleryMedia, PlaceholderBadge } from "./GalleryMedia";

type Filter = "All" | GalleryCategory;

export function GalleryGrid() {
  const [filter, setFilter] = useState<Filter>("All");
  const items = filter === "All" ? gallery : gallery.filter((g) => g.category === filter);
  const filters: Filter[] = ["All", ...galleryCategories];

  return (
    <div>
      <div role="tablist" aria-label="Filter projects by job type" className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0" data-lenis-prevent>
        {filters.map((f) => {
          const count = f === "All" ? gallery.length : gallery.filter((g) => g.category === f).length;
          return (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 font-semibold whitespace-nowrap transition ${
                filter === f ? "border-safety bg-safety text-carbon-900" : "border-white/12 bg-carbon-800 text-carbon-200 hover:border-white/30 hover:text-plaster"
              }`}
            >
              {f}
              <span className={`rounded-full px-1.5 text-xs ${filter === f ? "bg-carbon-900/15" : "bg-white/8"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      <ul className="grid gap-6 md:grid-cols-2" aria-live="polite">
        {items.map((item) => (
          <li key={item.id} className="card-dark overflow-hidden p-3">
            <BeforeAfterSlider label={item.title} before={<GalleryMedia item={item} side="before" />} after={<GalleryMedia item={item} side="after" />} />
            <div className="px-3 pt-4 pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold">{item.title}</h2>
                <span className="rounded-full bg-white/8 px-3 py-1 text-xs font-bold tracking-wider text-carbon-200 uppercase">{item.category}</span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-carbon-300">
                <MapPin className="h-4 w-4 text-safety" aria-hidden="true" /> {item.city}, OK
              </p>
              <p className="mt-2 text-carbon-200">{item.summary}</p>
              {!item.beforePhoto && (
                <div className="mt-3">
                  <PlaceholderBadge />
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
