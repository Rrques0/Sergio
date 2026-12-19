import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Operations", template: "%s | Operations Portal" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-carbon-950 text-[15px] md:text-base">{children}</div>;
}
