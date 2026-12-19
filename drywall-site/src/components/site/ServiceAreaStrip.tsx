import Link from "next/link";
import { MapPin } from "lucide-react";
import { serviceArea } from "@/config/company";

export function ServiceAreaStrip() {
  return (
    <ul className="flex flex-wrap gap-2.5">
      {serviceArea.map((c) => (
        <li key={c.slug}>
          <Link
            href={`/service-area/${c.slug}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/12 bg-carbon-800 px-4 font-semibold text-plaster transition hover:border-safety hover:text-safety"
          >
            <MapPin className="h-4 w-4 text-safety" aria-hidden="true" />
            {c.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
