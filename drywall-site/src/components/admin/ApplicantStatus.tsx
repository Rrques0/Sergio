"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { APPLICANT_STATUSES, type ApplicantStatusName } from "@/lib/labels";
import { adminFetch } from "./api";

export function ApplicantStatusSelect({ id, status }: { id: string; status: ApplicantStatusName }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  return (
    <select
      aria-label="Applicant status"
      className="field min-h-10 py-2 text-sm"
      value={value}
      onChange={async (e) => {
        const next = e.target.value as ApplicantStatusName;
        setValue(next);
        try {
          await adminFetch(`/api/admin/applicants/${id}`, "PATCH", { status: next });
          router.refresh();
        } catch {
          setValue(status);
        }
      }}
    >
      {APPLICANT_STATUSES.map((s) => (
        <option key={s} value={s}>
          {s.charAt(0) + s.slice(1).toLowerCase()}
        </option>
      ))}
    </select>
  );
}
