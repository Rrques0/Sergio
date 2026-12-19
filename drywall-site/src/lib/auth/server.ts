import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { can, type Permission } from "./permissions";
import { SESSION_COOKIE, verifySession, type Session } from "./session";

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value, env().SESSION_SECRET);
}

/** For server components: redirects to login or to the role's home page. */
export async function requirePage(permission: Permission): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (!can(session.role, permission)) redirect(session.role === "CREW" ? "/admin/jobs" : "/admin");
  return session;
}

type ApiAuth = { ok: true; session: Session } | { ok: false; response: NextResponse };

/**
 * For /api/admin/* handlers: verifies the session cookie, the permission, and —
 * for state-changing requests — that the request came from this site (CSRF guard).
 */
export async function requireApi(request: Request, permission: Permission): Promise<ApiAuth> {
  if (request.method !== "GET" && request.method !== "HEAD" && !sameOrigin(request)) {
    return { ok: false, response: NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 }) };
  }
  const session = await getSession();
  if (!session) return { ok: false, response: NextResponse.json({ error: "Not signed in." }, { status: 401 }) };
  if (!can(session.role, permission)) {
    return { ok: false, response: NextResponse.json({ error: "Your role can't do that." }, { status: 403 }) };
  }
  return { ok: true, session };
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
