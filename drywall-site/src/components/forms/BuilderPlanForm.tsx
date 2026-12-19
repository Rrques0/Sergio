"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { company, serviceArea } from "@/config/company";
import { serviceTypeLabel, TIMELINES, timelineLabel } from "@/lib/labels";
import { errProps, Field, FormAlert, Honeypot } from "./fields";
import { FileDrop } from "./FileDrop";
import { useFormSubmit } from "./useFormSubmit";

const PLAN_RULES = { maxFiles: 5, maxMb: 30, accept: ["application/pdf", "image/jpeg", "image/png", "image/webp"] };
const PROJECT_TYPES = ["NEW_CONSTRUCTION", "WATER_DAMAGE_RESTORATION", "REMODEL_BASEMENT", "HANG_FINISH"] as const;

export function BuilderPlanForm() {
  const [plans, setPlans] = useState<File[]>([]);
  const [done, setDone] = useState(false);
  const { state, onSubmit, markStarted } = useFormSubmit<{ ok: true }>("/api/builder-plans", {
    prepare: (fd) => plans.forEach((p) => fd.append("plans", p)),
    onSuccess: () => setDone(true),
  });
  const fe = state.fieldErrors;

  if (done) {
    return (
      <div className="rounded-2xl border border-safety/40 bg-safety/10 p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto h-12 w-12 text-safety" aria-hidden="true" />
        <h3 className="mt-4 text-2xl font-black">Plans received.</h3>
        <p className="mt-2 text-carbon-200">
          The construction manager will confirm receipt within {company.promises.callBackWithin} and send your quote within {company.promises.quoteWithin}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} onFocus={markStarted} noValidate className="relative space-y-5">
      <Honeypot />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Your name" required error={fe.name}>
          <input {...errProps("name", fe.name)} className="field" autoComplete="name" required />
        </Field>
        <Field id="companyName" label="Company" required error={fe.companyName}>
          <input {...errProps("companyName", fe.companyName)} className="field" autoComplete="organization" required />
        </Field>
        <Field id="phone" label="Phone" required error={fe.phone}>
          <input {...errProps("phone", fe.phone)} className="field" type="tel" inputMode="tel" autoComplete="tel" required />
        </Field>
        <Field id="email" label="Email" required error={fe.email}>
          <input {...errProps("email", fe.email)} className="field" type="email" inputMode="email" autoComplete="email" required />
        </Field>
        <Field id="projectName" label="Project / subdivision" error={fe.projectName}>
          <input {...errProps("projectName", fe.projectName)} className="field" />
        </Field>
        <Field id="city" label="Job city" required error={fe.city}>
          <input {...errProps("city", fe.city)} className="field" list="builder-city-options" required />
          <datalist id="builder-city-options">
            {serviceArea.map((c) => (
              <option key={c.slug} value={c.name} />
            ))}
          </datalist>
        </Field>
        <Field id="service" label="Project type" required error={fe.service}>
          <select {...errProps("service", fe.service)} className="field" defaultValue="" required>
            <option value="" disabled>
              Choose one…
            </option>
            {PROJECT_TYPES.map((s) => (
              <option key={s} value={s}>
                {serviceTypeLabel[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="timeline" label="Drywall start" required error={fe.timeline}>
          <select {...errProps("timeline", fe.timeline)} className="field" defaultValue="" required>
            <option value="" disabled>
              Choose one…
            </option>
            {TIMELINES.map((t) => (
              <option key={t} value={t}>
                {timelineLabel[t]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <FileDrop label="Plans / blueprints" files={plans} onChange={setPlans} rules={PLAN_RULES} error={fe.plans} kind="plan" />
      <Field id="notes" label="Scope notes" error={fe.notes}>
        <textarea {...errProps("notes", fe.notes)} className="field min-h-28" maxLength={2000} placeholder="Finish level, texture, ceiling heights, schedule constraints." />
      </Field>
      <FormAlert message={state.status === "error" ? state.message : undefined} />
      <button type="submit" className="btn-quote w-full text-lg" disabled={state.status === "submitting"}>
        {state.status === "submitting" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
        {state.status === "submitting" ? "Uploading plans…" : "Send Plans for a Quote"}
      </button>
    </form>
  );
}
