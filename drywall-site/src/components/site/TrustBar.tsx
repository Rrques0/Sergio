import { ShieldCheck, Users, MapPin } from "lucide-react";
import { company } from "@/config/company";

const icons = [ShieldCheck, Users, MapPin];

export function TrustBar({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${className}`} aria-label="Why homeowners and builders trust us">
      {company.trustBar.map((item, i) => {
        const Icon = icons[i] ?? ShieldCheck;
        return (
          <li key={item} className="flex items-center gap-2 font-display text-sm font-bold tracking-wide text-plaster sm:text-base">
            <Icon className="h-5 w-5 text-safety" aria-hidden="true" />
            {item}
          </li>
        );
      })}
    </ul>
  );
}
