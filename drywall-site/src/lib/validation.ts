import { z } from "zod";
import { APPLICANT_ROLES, APPLICANT_STATUSES, JOB_STATUSES, LEAD_STATUSES, ROLES, SERVICE_TYPES, TIMELINES } from "./labels";

/** Normalizes US phone numbers to +1XXXXXXXXXX. */
export const phoneSchema = z
  .string({ error: "Phone number is required." })
  .trim()
  .transform((v) => v.replace(/[^\d]/g, ""))
  .refine((d) => d.length === 10 || (d.length === 11 && d.startsWith("1")), "Enter a 10-digit phone number.")
  .transform((d) => `+1${d.slice(-10)}`);

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
const optionalText = (max: number) =>
  text(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const name = z.string({ error: "Name is required." }).trim().min(2, "Name is required.").max(100);
const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true" || v === "yes");

export const leadSchema = z.object({
  name,
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .transform((v) => (v ? v : undefined))
    .pipe(z.email("Enter a valid email or leave it blank.").optional()),
  address: optionalText(200),
  city: z.string({ error: "City is required." }).trim().min(2, "City is required.").max(80),
  service: z.enum(SERVICE_TYPES, { error: "Pick a job type." }),
  timeline: z.enum(TIMELINES, { error: "Pick a timeline." }),
  notes: optionalText(2000),
  smsConsent: checkbox,
});
export type LeadInput = z.infer<typeof leadSchema>;

export const builderPlanSchema = z.object({
  name,
  companyName: z.string({ error: "Company is required." }).trim().min(2, "Company is required.").max(120),
  phone: phoneSchema,
  email: z.email("Enter a valid email.").max(160),
  projectName: optionalText(160),
  city: z.string({ error: "City is required." }).trim().min(2, "City is required.").max(80),
  service: z.enum(["NEW_CONSTRUCTION", "WATER_DAMAGE_RESTORATION", "REMODEL_BASEMENT", "HANG_FINISH"], { error: "Pick a project type." }),
  timeline: z.enum(TIMELINES, { error: "Pick a timeline." }),
  notes: optionalText(2000),
});
export type BuilderPlanInput = z.infer<typeof builderPlanSchema>;

export const applicantSchema = z.object({
  name,
  phone: phoneSchema,
  role: z.enum(APPLICANT_ROLES, { error: "Pick a role." }),
  yearsExperience: z.coerce.number({ error: "Enter years of experience." }).int().min(0, "Enter 0 or more.").max(60, "Enter 60 or fewer."),
  ownTools: z.enum(["yes", "no"], { error: "Let us know about tools." }).transform((v) => v === "yes"),
  notes: optionalText(1000),
});
export type ApplicantInput = z.infer<typeof applicantSchema>;

/* ───────────── admin ───────────── */

export const loginSchema = z.object({
  role: z.enum(ROLES),
  password: z.string().min(1).max(200),
});

export const leadUpdateSchema = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  internalNotes: z.string().trim().max(5000).optional(),
  lostReason: z.string().trim().max(500).optional(),
});

const money = z.coerce.number().min(-1_000_000).max(10_000_000);
const nonNegMoney = z.coerce.number().min(0).max(10_000_000);

export const quoteInputSchema = z.object({
  repairs: z.array(z.object({ key: z.string().max(60), qty: z.coerce.number().int().min(0).max(500) })).max(30),
  sqft: z.coerce.number().min(0).max(1_000_000),
  finishLevel: z.union([z.coerce.number().int().min(0).max(5), z.null()]),
  textureKey: z.union([z.string().max(60), z.null()]),
  textureSqft: z.coerce.number().min(0).max(1_000_000),
  includeTripCharge: z.boolean(),
  adjustment: money,
});

export const sendQuoteSchema = z.object({
  leadId: z.string().min(1).max(40),
  input: quoteInputSchema,
  createDepositLink: z.boolean().default(false),
  sendText: z.boolean().default(false),
});

export const costEntrySchema = z.object({
  laborHours: z.coerce.number().min(0).max(500),
  materialCost: nonNegMoney,
  dumpFees: nonNegMoney,
  note: z.string().trim().max(500).optional(),
  workDate: z.iso.date().optional(),
});

export const jobUpdateSchema = z.object({
  status: z.enum(JOB_STATUSES).optional(),
  quotedPrice: nonNegMoney.optional(),
  scheduledFor: z.union([z.iso.date(), z.literal("")]).optional(),
  notes: z.string().trim().max(5000).optional(),
});

export const applicantUpdateSchema = z.object({
  status: z.enum(APPLICANT_STATUSES),
});

export const priceSheetUpdateSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        amount: z.coerce.number().min(0).max(1_000_000),
        active: z.boolean(),
      }),
    )
    .min(1)
    .max(200),
});
