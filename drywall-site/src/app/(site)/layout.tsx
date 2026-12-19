import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { JsonLd } from "@/components/site/JsonLd";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { StickyMobileBar } from "@/components/site/StickyMobileBar";
import { localBusinessJsonLd } from "@/lib/site";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <Header />
      <main id="main" className="min-h-[60vh]">
        {children}
      </main>
      <Footer />
      <StickyMobileBar />
      <JsonLd data={localBusinessJsonLd()} />
    </>
  );
}
