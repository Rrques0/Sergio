"use client";

import { useState } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { ROLES, type Role } from "@/lib/labels";
import { adminFetch } from "./api";

const ROLE_LABEL: Record<Role, string> = { OWNER: "Owner", OFFICE: "Office", CREW: "Crew" };

export function LoginForm() {
  const [role, setRole] = useState<Role>("OWNER");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const r = await adminFetch<{ ok: true; redirect: string }>("/api/admin/login", "POST", { role, password });
      window.location.href = r.redirect;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset>
        <legend className="field-label">Sign in as</legend>
        <div className="grid grid-cols-3 gap-2">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={role === r}
              onClick={() => setRole(r)}
              className={`min-h-12 rounded-xl border font-semibold ${role === r ? "border-safety bg-safety text-carbon-900" : "border-white/12 bg-carbon-900 text-carbon-200"}`}
            >
              {ROLE_LABEL[r]}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="password" className="field-label">
          Password
        </label>
        <input id="password" type="password" autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <button type="submit" className="btn-quote w-full" disabled={busy || !password}>
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <LockKeyhole className="h-5 w-5" />} Sign in
      </button>
    </form>
  );
}
