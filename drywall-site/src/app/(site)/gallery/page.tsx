import type { Metadata } from "next";
import { FinalCta } from "@/components/site/FinalCta";
import { GalleryGrid } from "@/components/site/GalleryGrid";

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
            <h1 className="text-[1.85rem] leading-[1.1] font-bold sm:text-4xl lg:text-[2.6rem]">Project Gallery — Tulsa Before &amp; After</h1>
          </div>
          <GalleryGrid />
        </div>
      </section>
      <FinalCta title="Want yours to look like the “after”?" />
    </>
  );
}
