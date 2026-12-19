import "server-only";
import { z } from "zod";

const optional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  ADMIN_PASSWORD: z.string().min(12, "ADMIN_PASSWORD must be at least 12 characters"),
  OFFICE_PASSWORD: optional,
  CREW_PASSWORD: optional,
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  UPLOAD_DIR: z.string().min(1).default("/data/uploads"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),

  OFFICE_ALERT_PHONE: optional,
  TWILIO_ACCOUNT_SID: optional,
  TWILIO_AUTH_TOKEN: optional,
  TWILIO_FROM_NUMBER: optional,
  TWILIO_MESSAGING_SERVICE_SID: optional,
  OPENPHONE_API_KEY: optional,
  OPENPHONE_FROM_NUMBER: optional,
  SMS_WEBHOOK_URL: optional,
  SMS_WEBHOOK_SECRET: optional,
  STRIPE_SECRET_KEY: optional,
  GOOGLE_REVIEW_URL: optional,
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validated server environment. Throws a readable error listing every bad variable. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  if (parsed.data.OFFICE_PASSWORD && parsed.data.OFFICE_PASSWORD.length < 12) {
    throw new Error("Invalid environment configuration:\n  - OFFICE_PASSWORD must be at least 12 characters");
  }
  if (parsed.data.CREW_PASSWORD && parsed.data.CREW_PASSWORD.length < 12) {
    throw new Error("Invalid environment configuration:\n  - CREW_PASSWORD must be at least 12 characters");
  }
  cached = parsed.data;
  return cached;
}
