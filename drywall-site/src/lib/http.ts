import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { clientIp, rateLimit } from "./rate-limit";

export function badRequest(message: string, fieldErrors?: Record<string, string>) {
  return NextResponse.json({ error: message, fieldErrors }, { status: 400 });
}

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Returns a 429 response when the caller is over the limit, otherwise null. */
export function limitOrNull(request: Request, scope: string, limit: number, windowMs: number): NextResponse | null {
  const result = rateLimit(`${scope}:${clientIp(request)}`, limit, windowMs);
  if (result.ok) return null;
  return NextResponse.json(
    { error: "Too many requests. Please call us instead, or try again shortly." },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  );
}

/** Spam traps shared by every public form: a hidden honeypot field and a minimum fill time. */
export function isLikelySpam(form: FormData): boolean {
  const honeypot = form.get("company_website");
  if (typeof honeypot === "string" && honeypot.trim() !== "") return true;
  const startedAt = Number(form.get("form_started_at"));
  if (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < 2500) return true;
  return false;
}

export function formString(form: FormData, key: string): string | undefined {
  const v = form.get(key);
  return typeof v === "string" ? v : undefined;
}

export function formFiles(form: FormData, key: string): File[] {
  return form.getAll(key).filter((v): v is File => typeof v !== "string" && v.size > 0);
}
