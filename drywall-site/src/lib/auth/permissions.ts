import type { Role } from "@/lib/labels";

/** What each role may do in the operations portal. */
export const PERMISSIONS = {
  viewDashboard: ["OWNER", "OFFICE"],
  viewLeads: ["OWNER", "OFFICE"],
  manageLeads: ["OWNER", "OFFICE"],
  buildQuotes: ["OWNER", "OFFICE"],
  viewJobs: ["OWNER", "OFFICE", "CREW"],
  viewJobFinancials: ["OWNER", "OFFICE"],
  logJobCosts: ["OWNER", "OFFICE", "CREW"],
  manageJobs: ["OWNER", "OFFICE"],
  viewApplicants: ["OWNER", "OFFICE"],
  editPriceSheet: ["OWNER"],
  exportData: ["OWNER", "OFFICE"],
  viewFiles: ["OWNER", "OFFICE", "CREW"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

/** Where each role lands after login. */
export function homeFor(role: Role): string {
  return role === "CREW" ? "/admin/jobs" : "/admin";
}
