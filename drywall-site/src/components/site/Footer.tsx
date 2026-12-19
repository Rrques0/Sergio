import Link from "next/link";
import { MapPin, Phone, Clock, Mail } from "lucide-react";
import { company, fullAddress, serviceArea, services, telHref } from "@/config/company";
import { Logo } from "./Logo";
import { NAV } from "./nav";

export function Footer() {
  return (
    <footer className="border-t border-white/8 bg-carbon-950 pb-28 md:pb-0">
      <div className="container-x grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-4">
        {/* NAP — must match the Google Business Profile exactly. */}
        <div className="space-y-4" itemScope itemType="https://schema.org/HomeAndConstructionBusiness">
          <Logo />
          <p className="font-display text-lg font-bold text-plaster" itemProp="name">
            {company.name}
          </p>
          <ul className="space-y-3 text-[15px] text-carbon-200">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-safety" aria-hidden="true" />
              <span itemProp="address">{fullAddress()}</span>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-safety" aria-hidden="true" />
              <a href={telHref()} className="hover:text-plaster" itemProp="telephone">
                {company.phone.display}
              </a>
            </li>
            <li className="flex gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-safety" aria-hidden="true" />
              <span>{company.email}</span>
            </li>
            <li className="flex gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-safety" aria-hidden="true" />
              <span>
                {company.hours.map((h) => (
                  <span key={h} className="block">
                    {h}
                  </span>
                ))}
              </span>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="eyebrow mb-4">Company</h2>
          <ul className="space-y-2.5 text-[15px]">
            {[...NAV, { href: "/quote", label: "Get a Quote" }].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-carbon-200 hover:text-plaster">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="eyebrow mb-4">Services</h2>
          <ul className="space-y-2.5 text-[15px]">
            {services.map((s) => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`} className="text-carbon-200 hover:text-plaster">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="eyebrow mb-4">Service Area</h2>
          <ul className="space-y-2.5 text-[15px]">
            {serviceArea.map((c) => (
              <li key={c.slug}>
                <Link href={`/service-area/${c.slug}`} className="text-carbon-200 hover:text-plaster">
                  Drywall in {c.name}, OK
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/8">
        <div className="container-x flex flex-col gap-3 py-6 text-sm text-carbon-300 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {company.name}. {company.trustBar.join(" • ")}.
          </p>
          <p className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-safety" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-safety" />
            </span>
            Every lead answered within {company.promises.callBackWithin}. Quotes within {company.promises.quoteWithin}.
          </p>
        </div>
      </div>
    </footer>
  );
}
