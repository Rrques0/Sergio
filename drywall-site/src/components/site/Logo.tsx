import Link from "next/link";
import { company } from "@/config/company";
import { withBase } from "@/lib/site";

/** Header lock-up: the "DG" badge plus a wordmark set like the logo (THE DRYWALL / GUYS). */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label={`${company.name} — home`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static badge; works unchanged in the static preview */}
      <img src={withBase(company.logoPath)} alt="" width={160} height={141} className="h-10 w-auto shrink-0 drop-shadow-[0_0_10px_rgba(255,85,0,0.35)] sm:h-11" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-[16px] font-extrabold tracking-tight text-plaster italic sm:text-[17px]">
          <span className="mr-1 text-[11px] font-bold tracking-[0.18em] text-safety not-italic">THE</span>DRYWALL
        </span>
        <span className="mt-0.5 font-display text-[12px] font-extrabold tracking-[0.42em] text-safety">GUYS</span>
      </span>
    </Link>
  );
}
