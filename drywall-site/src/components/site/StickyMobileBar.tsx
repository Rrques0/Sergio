import Link from "next/link";
import { Phone, FileText } from "lucide-react";
import { company, telHref } from "@/config/company";

/** Fixed bottom bar on phones: Call (charcoal) + Get a Quote (safety orange). Present on every public page. */
export function StickyMobileBar() {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-carbon-900/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
      role="region"
      aria-label="Quick contact"
    >
      <div className="grid grid-cols-2 gap-2.5">
        <a href={telHref()} aria-label={`Call ${company.phone.display}`} className="btn min-h-13 border border-white/15 bg-carbon-700 text-[15px] text-plaster">
          <Phone className="h-5 w-5 text-safety" aria-hidden="true" />
          <span>Call Now</span>
        </a>
        <Link href="/quote" className="btn min-h-13 bg-safety text-[15px] text-carbon-900">
          <FileText className="h-5 w-5" aria-hidden="true" />
          Get a Quote
        </Link>
      </div>
    </div>
  );
}
