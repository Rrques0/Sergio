import "server-only";
import { env } from "@/lib/env";

/**
 * Outbound text messages. Provider order:
 *   1. OpenPhone   (OPENPHONE_API_KEY + OPENPHONE_FROM_NUMBER)
 *   2. Twilio      (TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM_NUMBER or TWILIO_MESSAGING_SERVICE_SID)
 *   3. Webhook     (SMS_WEBHOOK_URL — Zapier / Make / n8n; JSON body { to, body, event })
 * With none configured, sendSms returns { sent: false } and the portal falls back
 * to a one-tap "open in Messages" link so nothing is ever blocked.
 */

export type SmsEvent = "lead_auto_reply" | "office_alert" | "quote" | "review_request";
export type SmsResult = { sent: true; provider: string } | { sent: false; reason: string };

export function smsConfigured(): boolean {
  const e = env();
  return Boolean(
    (e.OPENPHONE_API_KEY && e.OPENPHONE_FROM_NUMBER) ||
      (e.TWILIO_ACCOUNT_SID && e.TWILIO_AUTH_TOKEN && (e.TWILIO_FROM_NUMBER || e.TWILIO_MESSAGING_SERVICE_SID)) ||
      e.SMS_WEBHOOK_URL,
  );
}

export async function sendSms(to: string, body: string, event: SmsEvent): Promise<SmsResult> {
  const e = env();
  try {
    if (e.OPENPHONE_API_KEY && e.OPENPHONE_FROM_NUMBER) {
      const res = await fetch("https://api.openphone.com/v1/messages", {
        method: "POST",
        headers: { Authorization: e.OPENPHONE_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ content: body, from: e.OPENPHONE_FROM_NUMBER, to: [to] }),
        signal: AbortSignal.timeout(10_000),
      });
      return res.ok ? { sent: true, provider: "openphone" } : { sent: false, reason: `OpenPhone responded ${res.status}` };
    }

    if (e.TWILIO_ACCOUNT_SID && e.TWILIO_AUTH_TOKEN && (e.TWILIO_FROM_NUMBER || e.TWILIO_MESSAGING_SERVICE_SID)) {
      const params = new URLSearchParams({ To: to, Body: body });
      if (e.TWILIO_MESSAGING_SERVICE_SID) params.set("MessagingServiceSid", e.TWILIO_MESSAGING_SERVICE_SID);
      else if (e.TWILIO_FROM_NUMBER) params.set("From", e.TWILIO_FROM_NUMBER);
      const auth = Buffer.from(`${e.TWILIO_ACCOUNT_SID}:${e.TWILIO_AUTH_TOKEN}`).toString("base64");
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(e.TWILIO_ACCOUNT_SID)}/Messages.json`, {
        method: "POST",
        headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
        body: params,
        signal: AbortSignal.timeout(10_000),
      });
      return res.ok ? { sent: true, provider: "twilio" } : { sent: false, reason: `Twilio responded ${res.status}` };
    }

    if (e.SMS_WEBHOOK_URL) {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (e.SMS_WEBHOOK_SECRET) headers["X-Webhook-Secret"] = e.SMS_WEBHOOK_SECRET;
      const res = await fetch(e.SMS_WEBHOOK_URL, {
        method: "POST",
        headers,
        body: JSON.stringify({ to, body, event }),
        signal: AbortSignal.timeout(10_000),
      });
      return res.ok ? { sent: true, provider: "webhook" } : { sent: false, reason: `Webhook responded ${res.status}` };
    }

    return { sent: false, reason: "No text-message provider configured" };
  } catch (err) {
    console.error(`[sms] ${event} failed`, err instanceof Error ? err.message : err);
    return { sent: false, reason: "Text provider unreachable" };
  }
}

/** sms: deep link so a phone can send the same message manually. */
export function smsLink(to: string, body: string): string {
  return `sms:${to}?&body=${encodeURIComponent(body)}`;
}
