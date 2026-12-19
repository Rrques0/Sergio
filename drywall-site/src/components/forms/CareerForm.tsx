"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { APPLICANT_ROLES, applicantRoleLabel, type ApplicantRoleName } from "@/lib/labels";
import { errProps, Field, FormAlert, Honeypot } from "./fields";
import { useFormSubmit } from "./useFormSubmit";

export function CareerForm() {
  const preset = useSearchParams().get("role");
  const defaultRole = APPLICANT_ROLES.includes(preset as ApplicantRoleName) ? (preset as ApplicantRoleName) : "";
  const [done, setDone] = useState(false);
  const { state, onSubmit, markStarted } = useFormSubmit<{ ok: true }>("/api/careers", { onSuccess: () => setDone(true) });
  const fe = state.fieldErrors;

  if (done) {
    return (
      <div className="rounded-2xl border border-safety/40 bg-safety/10 p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto h-12 w-12 text-safety" aria-hidden="true" />
        <h3 className="mt-4 text-2xl font-black">Application sent.</h3>
        <p className="mt-2 text-carbon-200">Thanks. We read every one and will call you if it&apos;s a fit.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} onFocus={markStarted} noValidate className="relative space-y-5">
      <Honeypot />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Name" required error={fe.name}>
          <input {...errProps("name", fe.name)} className="field" autoComplete="name" required />
        </Field>
        <Field id="phone" label="Phone" required error={fe.phone}>
          <input {...errProps("phone", fe.phone)} className="field" type="tel" inputMode="tel" autoComplete="tel" required />
        </Field>
        <Field id="role" label="Role" required error={fe.role}>
          <select key={defaultRole} {...errProps("role", fe.role)} className="field" defaultValue={defaultRole} required>
            <option value="" disabled>
              Choose one…
            </option>
            {APPLICANT_ROLES.map((r) => (
              <option key={r} value={r}>
                {applicantRoleLabel[r]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="yearsExperience" label="Years of experience" required error={fe.yearsExperience}>
          <input {...errProps("yearsExperience", fe.yearsExperience)} className="field" type="number" inputMode="numeric" min={0} max={60} required />
        </Field>
      </div>
      <fieldset>
        <legend className="field-label">
          Do you have your own tools? <span className="text-safety" aria-hidden="true">*</span>
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            ["yes", "Yes"],
            ["no", "Not yet"],
          ].map(([value, label]) => (
            <label
              key={value}
              className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/12 bg-carbon-900 font-semibold has-[:checked]:border-safety has-[:checked]:bg-safety/15 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-safety"
            >
              <input type="radio" name="ownTools" value={value} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
        {fe.ownTools && (
          <p className="field-error" role="alert">
            {fe.ownTools}
          </p>
        )}
      </fieldset>
      <Field id="notes" label="Anything else" error={fe.notes}>
        <textarea {...errProps("notes", fe.notes)} className="field min-h-24" maxLength={1000} placeholder="Where you've worked, what you're best at, when you can start." />
      </Field>
      <FormAlert message={state.status === "error" ? state.message : undefined} />
      <button type="submit" className="btn-quote w-full text-lg" disabled={state.status === "submitting"}>
        {state.status === "submitting" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
        Apply in 60 Seconds
      </button>
    </form>
  );
}
