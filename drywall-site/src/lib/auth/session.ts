/**
 * Signed session cookie (HMAC-SHA256 via Web Crypto) — works in both the
 * Edge middleware and Node route handlers. No session table to manage.
 */
import { ROLES, type Role } from "@/lib/labels";

export const SESSION_COOKIE = "dw_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 12;

export type Session = { role: Role; iat: number; exp: number };

const encoder = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signSession(role: Role, secret: string, now = Date.now()): Promise<string> {
  const iat = Math.floor(now / 1000);
  const payload: Session = { role, iat, exp: iat + SESSION_TTL_SECONDS };
  const body = b64url(encoder.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(body)));
  return `${body}.${b64url(sig)}`;
}

export async function verifySession(token: string | undefined, secret: string | undefined, now = Date.now()): Promise<Session | null> {
  if (!token || !secret || secret.length < 32) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const sigBytes = fromB64url(sig);
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), sigBytes as BufferSource, encoder.encode(body));
    if (!ok) return null;
    const parsed: unknown = JSON.parse(new TextDecoder().decode(fromB64url(body)));
    if (!parsed || typeof parsed !== "object") return null;
    const { role, iat, exp } = parsed as Record<string, unknown>;
    if (typeof role !== "string" || !(ROLES as readonly string[]).includes(role)) return null;
    if (typeof iat !== "number" || typeof exp !== "number") return null;
    if (exp * 1000 <= now) return null;
    return { role: role as Role, iat, exp };
  } catch {
    return null;
  }
}
