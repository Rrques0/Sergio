"use client";

import { useState } from "react";
import { ChevronRight, Star } from "lucide-react";
import { SAMPLE_REVIEW_LABEL } from "@/config/company";

type Review = { readonly quote: string; readonly attribution: string };

/** One review at a time in an orange-edged strip; the chevron steps to the next. */
export function ReviewStrip({ reviews, className = "" }: { reviews: readonly Review[]; className?: string }) {
  const [i, setI] = useState(0);
  const r = reviews[i % reviews.length];
  if (!r) return null;
  return (
    <figure className={`flex items-center gap-4 rounded-xl border border-white/10 border-l-4 border-l-safety bg-carbon-800 py-4 pr-3 pl-5 ${className}`} aria-live="polite">
      <Star className="h-6 w-6 shrink-0 text-safety" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-carbon-300">[{SAMPLE_REVIEW_LABEL}]</p>
        <blockquote className="mt-0.5 text-[15px] text-plaster sm:text-base">“{r.quote}”</blockquote>
        <figcaption className="text-sm text-carbon-300">— {r.attribution}</figcaption>
      </div>
      {reviews.length > 1 && (
        <button
          type="button"
          onClick={() => setI((v) => v + 1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-carbon-300 transition hover:bg-white/5 hover:text-plaster"
          aria-label="Next sample review"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </figure>
  );
}
