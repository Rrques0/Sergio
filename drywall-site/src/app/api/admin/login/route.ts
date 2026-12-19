import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { homeFor } from "@/lib/auth/permissions";
import { sameOrigin } from "@/lib/auth/server";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { limitOrNull } from "@/lib/http";
import type { Role } from "@/lib/labels";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function passwordFor(role: Role): string | undefined {
  const e = env();
  if (role === "OWNER") return e.ADMIN_PASSWORD;
  if (role === "OFFICE") return e.OFFICE_PASSWORD;
  return e.CREW_PASSWORD;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  const limited = limitOrNull(request, "admin-login", 8, 15 * 60 * 1000);
  if (limited) return limited;

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a role and enter the password." }, { status: 400 });

  const expected = passwordFor(parsed.data.role);
  if (!expected || !safeEqual(parsed.data.password, expected)) {
    return NextResponse.json({ error: "Wrong password for that role." }, { status: 401 });
  }

  const token = await signSession(parsed.data.role, env().SESSION_SECRET);
  const res = NextResponse.json({ ok: true, redirect: homeFor(parsed.data.role) });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}
