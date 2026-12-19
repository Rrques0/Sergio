import type { Metadata } from "next";
import { Suspense } from "react";
import { HowItWorks } from "@/components/site/HowItWorks";
import { Section, SectionHeading } from "@/components/site/Section";
import { Confirmed } from "./Confirmed";

export const metadata: Metadata = {
  title: "Quote Request Received",
  robots: { index: false, follow: false },
};

export default function QuoteConfirmedPage() {
  return (
    <>
      <Suspense fallback={<div className="min-h-[36rem]" aria-hidden="true" />}>
        <Confirmed />
      </Suspense>
      <Section labelledBy="next-title">
        <SectionHeading id="next-title" eyebrow="What happens next" title="Here's the plan." />
        <HowItWorks />
      </Section>
    </>
  );
}
