"use client";

import { useRef, useState, type FormEvent } from "react";

export type SubmitState = { status: "idle" | "submitting" | "error"; message?: string; fieldErrors: Record<string, string> };

/**
 * Posts a multipart form to an API route, surfaces Zod field errors, and calls
 * onSuccess with the JSON body. `prepare` can swap/append data (e.g. compressed photos).
 */
export function useFormSubmit<T>(endpoint: string, opts: { onSuccess: (data: T) => void; prepare?: (fd: FormData) => Promise<void> | void }) {
  const [state, setState] = useState<SubmitState>({ status: "idle", fieldErrors: {} });
  const startedAt = useRef<number>(0);

  const markStarted = () => {
    if (!startedAt.current) startedAt.current = Date.now();
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.status === "submitting") return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("form_started_at", String(startedAt.current || Date.now() - 10_000));
    setState({ status: "submitting", fieldErrors: {} });
    try {
      if (process.env.NEXT_PUBLIC_DEMO === "1") {
        // Static preview build: no server. Check required fields, then show the real success flow.
        const missing: Record<string, string> = {};
        form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("[required]").forEach((el) => {
          if (!el.value.trim()) missing[el.name] = "Required.";
        });
        if (Object.keys(missing).length) {
          setState({ status: "error", message: "Please fill in the highlighted fields.", fieldErrors: missing });
          (form.elements.namedItem(Object.keys(missing)[0]!) as HTMLElement | null)?.focus?.();
          return;
        }
        await new Promise((r) => setTimeout(r, 700));
        opts.onSuccess({ ok: true, urgent: fd.get("timeline") === "ASAP" } as T);
        return;
      }
      if (opts.prepare) await opts.prepare(fd);
      const res = await fetch(endpoint, { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { error?: string; fieldErrors?: Record<string, string> } & T;
      if (!res.ok) {
        setState({ status: "error", message: data.error ?? "Something went wrong. Please call us.", fieldErrors: data.fieldErrors ?? {} });
        const first = data.fieldErrors ? Object.keys(data.fieldErrors)[0] : undefined;
        if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus?.();
        return;
      }
      opts.onSuccess(data);
    } catch {
      setState({ status: "error", message: "We couldn't reach the server. Check your connection or call us.", fieldErrors: {} });
    }
  }

  return { state, onSubmit, markStarted };
}
