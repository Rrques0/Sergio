import type { ReactNode } from "react";

type Tone = "dark" | "darker" | "light" | "navy";

const toneClass: Record<Tone, string> = {
  dark: "bg-carbon-900 text-plaster",
  darker: "bg-carbon-950 text-plaster",
  light: "bg-plaster text-carbon-900",
  navy: "bg-navy text-plaster",
};

export function Section({ children, tone = "dark", className = "", id, labelledBy }: { children: ReactNode; tone?: Tone; className?: string; id?: string; labelledBy?: string }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`${toneClass[tone]} py-16 sm:py-20 lg:py-28 ${className}`}>
      <div className="container-x">{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  id,
  light = false,
  align = "left",
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  id?: string;
  light?: boolean;
  align?: "left" | "center";
}) {
  return (
    <div className={`mb-10 max-w-3xl sm:mb-14 ${align === "center" ? "mx-auto text-center" : ""}`}>
      {eyebrow && <p className={`eyebrow mb-3 ${light ? "!text-safety-ink" : ""}`}>{eyebrow}</p>}
      <h2 id={id} className="text-3xl leading-[1.08] font-extrabold sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {intro && <p className={`mt-4 text-lg leading-relaxed ${light ? "text-carbon-600" : "text-carbon-200"}`}>{intro}</p>}
    </div>
  );
}
