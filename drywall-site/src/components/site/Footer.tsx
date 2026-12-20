import Link from "next/link";
import { company, fullAddress, serviceArea, services, telHref } from "@/config/company";
import { withBase } from "@/lib/site";
import { NAV } from "./nav";

/** Centered NAP footer with a live "dispatch status" bar. NAP must match the Google Business Profile exactly. */
export function Footer() {
  return (
    <footer id="site-footer" className="border-t border-white/8 bg-carbon-950 pb-28 md:pb-0">
      <div className="container-x py-14 text-center" itemScope itemType="https://schema.org/HomeAndConstructionBusiness">
        <meta itemProp="name" content={company.name} />
        {/* eslint-disable-next-line @next/next/no-img-element -- static logo card; works unchanged in the static preview */}
        <img
          src={withBase(company.logoFullPath)}
          alt={`${company.name} logo — ${company.slogan}`}
          width={876}
          height={840}
          loading="lazy"
          className="mx-auto h-40 w-auto rounded-2xl shadow-[0_0_40px_rgba(255,85,0,0.18)] sm:h-48"
        />
        <p className="mx-auto mt-4 max-w-3xl text-[15px] text-carbon-200">
          <span itemProp="address">{fullAddress()}</span>
          <span className="mx-2 text-carbon-500" aria-hidden="true">
            ·
          </span>
          <a href={telHref()} className="hover:text-plaster" itemProp="telephone">
            {company.phone.display}
          </a>
          <span className="mx-2 text-carbon-500" aria-hidden="true">
            ·
          </span>
          <span>{company.email}</span>
        </p>

        <hr className="mx-auto my-8 max-w-4xl border-white/8" />

        <nav aria-label="Footer">
          <ul className="mx-auto flex max-w-4xl flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
            {[...NAV, { href: "/quote", label: "Get a Quote" }].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-carbon-200 hover:text-plaster">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mx-auto mt-3 flex max-w-4xl flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
            {services.map((s) => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`} className="text-carbon-300 hover:text-plaster">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mx-auto mt-3 flex max-w-4xl flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
            {serviceArea.map((c) => (
              <li key={c.slug}>
                <Link href={`/service-area/${c.slug}`} className="text-carbon-300 hover:text-plaster">
                  Drywall in {c.name}, OK
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-8">
          <p className="text-xs font-bold tracking-[0.2em] text-carbon-300 uppercase">Hours</p>
          <p className="mt-1.5 text-[15px] text-carbon-200">{company.hours.join(" | ")}</p>
        </div>
      </div>

      <div className="border-t border-white/8 bg-carbon-900">
        <div className="container-x flex flex-col items-center gap-2 py-4 text-center text-sm text-carbon-300 md:flex-row md:justify-between md:text-left">
          <p className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-safety" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-safety" />
            </span>
            <span>
              <span className="font-semibold text-plaster">Dispatch:</span> every lead answered within {company.promises.callBackWithin} · written quotes within {company.promises.quoteWithin}
            </span>
          </p>
          <p>
            © {new Date().getFullYear()} {company.name} · {company.trustBar.join(" • ")}
          </p>
          {process.env.NEXT_PUBLIC_DEMO === "1" && <p className="text-carbon-400">Concept preview — placeholder content; forms are not connected yet.</p>}
        </div>
      </div>
    </footer>
  );
}
