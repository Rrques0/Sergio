import Link from "next/link";
import { CtaPair } from "@/components/site/CtaButtons";

export default function NotFound() {
  return (
    <section className="blueprint-grid">
      <div className="container-x py-24 text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-3 text-4xl font-black sm:text-6xl">This wall has a hole in it.</h1>
        <p className="mx-auto mt-4 max-w-lg text-lg text-carbon-200">The page you&apos;re looking for isn&apos;t here. We can still fix your drywall.</p>
        <CtaPair className="mt-8 justify-center" />
        <Link href="/" className="mt-6 inline-block font-semibold text-carbon-300 underline underline-offset-4">
          Back to home
        </Link>
      </div>
    </section>
  );
}
