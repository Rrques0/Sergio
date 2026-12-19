"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, Phone, X } from "lucide-react";
import { company, telHref } from "@/config/company";
import { Logo } from "./Logo";
import { NAV } from "./nav";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-300 ${scrolled || open ? "border-b border-white/8 bg-carbon-900/92 backdrop-blur-md" : "bg-carbon-900/60 backdrop-blur-sm"}`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-lg focus:bg-safety focus:px-4 focus:py-2 focus:text-carbon-900">
        Skip to content
      </a>
      <div className="container-x flex h-16 items-center justify-between gap-4 lg:h-18">
        <Logo />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-0.5 xl:gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`rounded-lg px-2 py-2 text-[14px] font-medium whitespace-nowrap transition xl:px-2.5 ${isActive(item.href) ? "text-safety" : "text-carbon-200 hover:text-plaster"}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <a href={telHref()} className="hidden items-center gap-1.5 rounded-lg px-2 py-2 text-sm whitespace-nowrap text-carbon-200 hover:text-plaster xl:inline-flex">
            <Phone className="h-4 w-4 text-safety" aria-hidden="true" />
            Call {company.phone.display}
          </a>
          <a
            href={telHref()}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-carbon-700 xl:hidden"
            aria-label={`Call ${company.phone.display}`}
          >
            <Phone className="h-5 w-5 text-safety" aria-hidden="true" />
          </a>
          <Link href="/quote" className="btn-quote min-h-11 gap-1.5 rounded-lg px-3.5 text-[15px] whitespace-nowrap sm:px-4">
            <span className="sm:hidden">Quote</span>
            <span className="hidden sm:inline">Get a Quote</span>
            <ArrowRight className="hidden h-4 w-4 sm:block" aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 text-plaster lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div id="mobile-menu" hidden={!open} className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/8 bg-carbon-900 lg:hidden" data-lenis-prevent>
        <nav aria-label="Mobile" className="container-x py-6 pb-32">
          <ul className="divide-y divide-white/8">
            {[{ href: "/", label: "Home" }, ...NAV, { href: "/quote", label: "Get a Quote" }].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`flex items-center justify-between py-4 font-display text-2xl font-bold ${pathname === item.href ? "text-safety" : "text-plaster"}`}
                >
                  {item.label}
                  <span aria-hidden="true" className="text-safety">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
