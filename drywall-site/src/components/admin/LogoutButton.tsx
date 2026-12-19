"use client";

import { LogOut } from "lucide-react";
import { adminFetch } from "./api";

export function LogoutButton() {
  return (
    <button
      type="button"
      onClick={async () => {
        await adminFetch("/api/admin/logout", "POST", {}).catch(() => undefined);
        window.location.href = "/admin/login";
      }}
      className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-carbon-300 hover:bg-white/5 hover:text-plaster"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
    </button>
  );
}
