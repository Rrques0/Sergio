/** Human labels for database enums. Safe to import from client components. */

export const SERVICE_TYPES = [
  "DRYWALL_REPAIR",
  "HANG_FINISH",
  "TEXTURE_MATCHING",
  "REMODEL_BASEMENT",
  "NEW_CONSTRUCTION",
  "WATER_DAMAGE_RESTORATION",
  "OTHER",
] as const;
export type ServiceTypeName = (typeof SERVICE_TYPES)[number];

export const serviceTypeLabel: Record<ServiceTypeName, string> = {
  DRYWALL_REPAIR: "Drywall Repair",
  HANG_FINISH: "Hang & Finish",
  TEXTURE_MATCHING: "Texture Matching",
  REMODEL_BASEMENT: "Remodel / Basement Finish",
  NEW_CONSTRUCTION: "New Construction",
  WATER_DAMAGE_RESTORATION: "Water-Damage Restoration",
  OTHER: "Something else",
};

export const TIMELINES = ["ASAP", "WITHIN_2_WEEKS", "WITHIN_A_MONTH", "FLEXIBLE"] as const;
export type TimelineName = (typeof TIMELINES)[number];
export const timelineLabel: Record<TimelineName, string> = {
  ASAP: "As soon as possible",
  WITHIN_2_WEEKS: "Within 2 weeks",
  WITHIN_A_MONTH: "Within a month",
  FLEXIBLE: "Flexible / planning ahead",
};

export const LEAD_STATUSES = ["NEW", "CALLED", "QUOTED", "WON", "COMPLETED", "LOST"] as const;
export type LeadStatusName = (typeof LEAD_STATUSES)[number];
export const leadStatusLabel: Record<LeadStatusName, string> = {
  NEW: "New",
  CALLED: "Called (<1hr)",
  QUOTED: "Quoted (<24hr)",
  WON: "Won",
  COMPLETED: "Completed",
  LOST: "Lost",
};

export const APPLICANT_ROLES = ["LABORER", "HANGER", "FINISHER", "CREW_LEAD"] as const;
export type ApplicantRoleName = (typeof APPLICANT_ROLES)[number];
export const applicantRoleLabel: Record<ApplicantRoleName, string> = {
  LABORER: "Laborer",
  HANGER: "Drywall Hanger",
  FINISHER: "Taper / Finisher",
  CREW_LEAD: "Crew Lead",
};

export const APPLICANT_STATUSES = ["NEW", "CONTACTED", "HIRED", "PASSED"] as const;
export type ApplicantStatusName = (typeof APPLICANT_STATUSES)[number];

export const JOB_STATUSES = ["SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELED"] as const;
export type JobStatusName = (typeof JOB_STATUSES)[number];
export const jobStatusLabel: Record<JobStatusName, string> = {
  SCHEDULED: "Scheduled",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELED: "Canceled",
};

export const ROLES = ["OWNER", "OFFICE", "CREW"] as const;
export type Role = (typeof ROLES)[number];
