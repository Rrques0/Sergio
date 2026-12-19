import { Camera, ClipboardCheck, Sparkles } from "lucide-react";
import { company } from "@/config/company";
import { Reveal } from "./Reveal";

const STEPS = [
  { icon: Camera, title: "Send Photos", body: `Use the quote form or text us. A construction manager calls you back within ${company.promises.callBackWithin}.` },
  { icon: ClipboardCheck, title: "Get Quote in 24 Hrs", body: `A written, line-item quote within ${company.promises.quoteWithin}. No surprise add-ons later.` },
  { icon: Sparkles, title: "We Finish It Clean", body: "Floors covered, dust contained, debris hauled. The construction manager checks the finish before we call it done." },
];

export function HowItWorks({ light = false }: { light?: boolean }) {
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      {STEPS.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 90} className={`relative p-7 ${light ? "card-light" : "card-dark"}`}>
          <span aria-hidden="true" className={`absolute top-5 right-6 font-display text-6xl font-black ${light ? "text-carbon-900/6" : "text-white/6"}`}>
            0{i + 1}
          </span>
          <s.icon className={`mb-5 h-8 w-8 ${light ? "text-safety-ink" : "text-safety"}`} aria-hidden="true" />
          <h3 className="text-xl font-extrabold">
            <span className="sr-only">Step {i + 1}: </span>
            {s.title}
          </h3>
          <p className={`mt-2 leading-relaxed ${light ? "text-carbon-600" : "text-carbon-200"}`}>{s.body}</p>
        </Reveal>
      ))}
    </ol>
  );
}
