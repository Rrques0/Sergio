import type { Metadata } from "next";
import { FinalCta } from "@/components/site/FinalCta";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { PageHero } from "@/components/site/PageHero";
import { Section } from "@/components/site/Section";

export const metadata: Metadata = {
  title: "Project Gallery — Tulsa Drywall Before & After",
  description: "Before and after drywall projects across the Tulsa metro: repairs, hang & finish, texture matching, remodels, basements, and new construction.",
  alternates: { canonical: "/gallery" },
};

export default function GalleryPage() {
  return (
    <>
      <PageHero
        eyebrow="Project gallery"
        title={
          <>
            Before. After. <span className="text-safety">Drag to compare.</span>
          </>
        }
        intro="Filter by job type and slide each project to see the finished wall. Real Tulsa-metro job photos are added here as projects are completed."
      />
      <Section>
        <GalleryGrid />
      </Section>
      <FinalCta title="Want yours to look like the “after”?" />
    </>
  );
}
