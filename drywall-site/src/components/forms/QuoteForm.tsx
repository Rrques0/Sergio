"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Loader2, Send } from "lucide-react";
import { serviceArea } from "@/config/company";
import { SERVICE_TYPES, serviceTypeLabel, TIMELINES, timelineLabel, type ServiceTypeName } from "@/lib/labels";
import { compressImage } from "./compressImage";
import { errProps, Field, FormAlert, Honeypot } from "./fields";
import { FileDrop } from "./FileDrop";
import { useFormSubmit } from "./useFormSubmit";

const PHOTO_RULES = { maxFiles: 8, maxMb: 10, accept: ["image/jpeg", "image/png", "image/webp"] };

export function QuoteForm({ aside }: { aside?: ReactNode } = {}) {
  const router = useRouter();
  const params = useSearchParams();
  const preset = params.get("type");
  const defaultService = SERVICE_TYPES.includes(preset as ServiceTypeName) ? (preset as ServiceTypeName) : "";
  const [photos, setPhotos] = useState<File[]>([]);
  const [timeline, setTimeline] = useState<string>("");

  const { state, onSubmit, markStarted } = useFormSubmit<{ ok: true; urgent: boolean }>("/api/leads", {
    prepare: async (fd) => {
      const compressed = await Promise.all(photos.map((p) => compressImage(p)));
      compressed.forEach((p) => fd.append("photos", p));
    },
    onSuccess: (data) => router.push(data.urgent ? "/quote/confirmed?urgent=1" : "/quote/confirmed"),
  });
  const fe = state.fieldErrors;

  return (
    <form onSubmit={onSubmit} onFocus={markStarted} noValidate className="relative space-y-5">
      <Honeypot />
      <div className={aside ? "grid items-stretch gap-5 md:grid-cols-2" : ""}>
        <FileDrop label="Photos of the damage or space" files={photos} onChange={setPhotos} rules={PHOTO_RULES} error={fe.photos} kind="photo" />
        {aside}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Name" required error={fe.name}>
          <input {...errProps("name", fe.name)} className="field" autoComplete="name" required maxLength={100} />
        </Field>
        <Field id="phone" label="Phone" required error={fe.phone}>
          <input {...errProps("phone", fe.phone)} className="field" type="tel" inputMode="tel" autoComplete="tel" required placeholder="(918) " />
        </Field>
      </div>
      <Field id="email" label="Email" error={fe.email}>
        <input {...errProps("email", fe.email)} className="field" type="email" inputMode="email" autoComplete="email" maxLength={160} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-[1.4fr_1fr]">
        <Field id="address" label="Street address" error={fe.address} hint="Only used to plan the visit. Never shown publicly.">
          <input {...errProps("address", fe.address)} className="field" autoComplete="street-address" maxLength={200} />
        </Field>
        <Field id="city" label="City" required error={fe.city}>
          <input {...errProps("city", fe.city)} className="field" list="city-options" autoComplete="address-level2" required maxLength={80} />
          <datalist id="city-options">
            {serviceArea.map((c) => (
              <option key={c.slug} value={c.name} />
            ))}
          </datalist>
        </Field>
      </div>
      <Field id="service" label="Job type" required error={fe.service}>
        <select {...errProps("service", fe.service)} className="field" defaultValue={defaultService} required>
          <option value="" disabled>
            Choose one…
          </option>
          {SERVICE_TYPES.map((s) => (
            <option key={s} value={s}>
              {serviceTypeLabel[s]}
            </option>
          ))}
        </select>
      </Field>

      <fieldset>
        <legend className="field-label">
          Timeline <span className="text-safety" aria-hidden="true">*</span>
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {TIMELINES.map((t) => (
            <label
              key={t}
              className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border px-3 text-center text-[15px] font-semibold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-safety ${
                timeline === t ? "border-safety bg-safety/15 text-plaster" : "border-white/12 bg-carbon-900 text-carbon-200"
              }`}
            >
              <input type="radio" name="timeline" value={t} className="sr-only" checked={timeline === t} onChange={() => setTimeline(t)} />
              {timelineLabel[t]}
            </label>
          ))}
        </div>
        {fe.timeline && (
          <p className="field-error" role="alert">
            {fe.timeline}
          </p>
        )}
      </fieldset>

      <Field id="notes" label="Notes" error={fe.notes}>
        <textarea {...errProps("notes", fe.notes)} className="field min-h-28" maxLength={2000} placeholder="Size of the area, what happened, texture, anything we should know." />
      </Field>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-carbon-900 p-4 text-[15px] text-carbon-200">
        <input type="checkbox" name="smsConsent" className="mt-1 h-5 w-5 shrink-0 accent-[#ff5500]" />
        <span>Text me updates about this quote. Message and data rates may apply. Reply STOP to opt out.</span>
      </label>

      <FormAlert message={state.status === "error" ? state.message : undefined} />

      <button type="submit" className="btn-quote w-full text-lg" disabled={state.status === "submitting"}>
        {state.status === "submitting" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
        {state.status === "submitting" ? (photos.length ? "Uploading photos…" : "Sending…") : "Get My Quote"}
      </button>
    </form>
  );
}
