import { company, fullAddress, serviceArea } from "@/config/company";

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

const isPlaceholder = (v: string) => v.includes("[PLACEHOLDER") || v.includes("[COMPANY NAME]");

/** schema.org LocalBusiness — fields that are still placeholders are left out. */
export function localBusinessJsonLd(): Record<string, unknown> {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    name: company.name,
    url: siteUrl(),
    areaServed: serviceArea.map((c) => ({ "@type": "City", name: `${c.name}, OK` })),
    slogan: company.tagline,
  };
  if (company.phone.e164) data.telephone = company.phone.e164;
  if (!isPlaceholder(company.email)) data.email = company.email;
  if (!isPlaceholder(fullAddress())) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: company.address.street,
      addressLocality: company.address.city,
      addressRegion: company.address.region,
      postalCode: company.address.postalCode,
      addressCountry: company.address.country,
    };
  }
  return data;
}

/** Prefix a /public asset path with the deploy base path (set only for the static preview build). */
export function withBase(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}
