"use client";

/** JSON request helper for the admin portal. Throws an Error with the server's message on failure. */
export async function adminFetch<T = { ok: true }>(url: string, method: "POST" | "PATCH" | "PUT", body: unknown): Promise<T> {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Session expired. Please sign in again.");
  }
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}
