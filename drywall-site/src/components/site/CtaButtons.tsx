import Link from "next/link";
import { Phone, ArrowRight } from "lucide-react";
import { company, telHref } from "@/config/company";

export function CallButton({ className = "", label }: { className?: string; label?: string }) {
  return (
    <a href={telHref()} className={`btn-call ${className}`}>
      <Phone className="h-5 w-5 text-safety" aria-hidden="true" />
      <span>{label ?? `Call ${company.phone.display}`}</span>
    </a>
  );
}

export function QuoteButton({ className = "", label = "Get a Quote", href = "/quote" }: { className?: string; label?: string; href?: string }) {
  return (
    <Link href={href} className={`btn-quote ${className}`}>
      <span>{label}</span>
      <ArrowRight className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}

/** The two conversion actions, side by side. Used in every page hero so both sit above the fold. */
export function CtaPair({ quoteLabel, quoteHref, className = "" }: { quoteLabel?: string; quoteHref?: string; className?: string }) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row ${className}`}>
      <QuoteButton label={quoteLabel} href={quoteHref} className="sm:min-w-48" />
      <CallButton />
    </div>
  );
}
