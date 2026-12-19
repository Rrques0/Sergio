import { Quote } from "lucide-react";
import { SAMPLE_REVIEW_LABEL } from "@/config/company";

/**
 * Review cards. Every card carries the sample label until real Google reviews
 * (used with the customer's permission) replace the entries in company.ts.
 */
export function SampleReviews({ reviews, tone = "dark" }: { reviews: readonly { quote: string; attribution: string }[]; tone?: "dark" | "light" }) {
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {reviews.map((r, i) => (
        <li key={i} className={`flex flex-col justify-between gap-6 p-6 ${tone === "dark" ? "card-dark" : "card-light"}`}>
          <div>
            <p className="mb-4 inline-flex rounded-full border border-dashed border-safety/60 px-3 py-1 text-xs font-semibold text-safety">{SAMPLE_REVIEW_LABEL}</p>
            <Quote className="mb-3 h-6 w-6 text-safety" aria-hidden="true" />
            <blockquote className={`text-lg leading-relaxed ${tone === "dark" ? "text-plaster" : "text-carbon-800"}`}>“{r.quote}”</blockquote>
          </div>
          <p className={`text-sm ${tone === "dark" ? "text-carbon-300" : "text-carbon-500"}`}>— {r.attribution}</p>
        </li>
      ))}
    </ul>
  );
}
