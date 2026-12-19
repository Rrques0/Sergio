import Image from "next/image";
import Link from "next/link";
import { company } from "@/config/company";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label={`${company.name} — home`}>
      {company.logoPath ? (
        <Image src={company.logoPath} alt={company.name} width={160} height={40} className="h-9 w-auto" priority />
      ) : (
        <>
          <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
            <rect x="1" y="1" width="30" height="30" rx="7" className="fill-safety" />
            <path d="M8 23 L8 9 L14 9 M14 9 L24 9 M8 16 L20 16" className="stroke-carbon-900" strokeWidth="3" strokeLinecap="round" fill="none" />
            <path d="M18 23 L26 15" className="stroke-carbon-900" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="max-w-[8.5rem] truncate font-display text-[15px] font-extrabold tracking-tight text-plaster sm:max-w-none">{company.shortName}</span>
            <span className="font-display text-[11px] font-bold tracking-[0.28em] text-safety uppercase">Drywall</span>
          </span>
        </>
      )}
    </Link>
  );
}
