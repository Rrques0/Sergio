import type { Metadata } from "next";
import { FinalCta } from "@/components/site/FinalCta";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { CtaPair } from "@/components/site/CtaButtons";

export const metadata: Metadata = {
  title: "Project Gallery — Tulsa Drywall Before & After",
  description: "Before and after drywall projects across the Tulsa metro: repairs, hang & finish, texture matching, remodels, basements, and new construction.",
  alternates: { canonical: "/gallery" },
};

export default function GalleryPage() {
  return (
    <>
      <section className="noise relative overflow-hidden border-b border-white/8">
        <div aria-hidden="true" className="pointer-events-none absolute top-24 left-1/2 h-[26rem] w-[40rem] -translate-x-1/2 rounded-full bg-safety/8 blur-3xl" />
        <div className="container-x relative pt-10 pb-16 sm:pt-14">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <h1 className="text-[2.1rem] leading-[1.06] font-bold sm:text-5xl">Project Gallery — Tulsa Before &amp; After</h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-carbon-200">Drag the split to compare. Real Tulsa-metro job photos replace these illustrations as projects are completed.</p>
            <CtaPair className="mt-6 justify-center" quoteLabel="Get a Quote" />
          </div>
          <GalleryGrid />
        </div>
      </section>
      <FinalCta title="Want yours to look like the “after”?" />
    </>
  );
}
