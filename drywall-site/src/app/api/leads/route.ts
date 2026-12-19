import { after, NextResponse } from "next/server";
import { badRequest, formFiles, formString, isLikelySpam, limitOrNull, zodFieldErrors } from "@/lib/http";
import { UPLOAD_RULES, validateUploads } from "@/lib/storage";
import { leadSchema } from "@/lib/validation";
import { createLeadWithFiles, notifyNewLead } from "@/server/leads";

export const runtime = "nodejs";

/** Residential quote request with optional job photos. */
export async function POST(request: Request) {
  const limited = limitOrNull(request, "leads", 6, 10 * 60 * 1000);
  if (limited) return limited;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return badRequest("Please submit the form again.");
  }

  // Bots get a normal-looking success so they don't retry.
  if (isLikelySpam(form)) return NextResponse.json({ ok: true, urgent: false });

  const parsed = leadSchema.safeParse({
    name: formString(form, "name"),
    phone: formString(form, "phone"),
    email: formString(form, "email"),
    address: formString(form, "address"),
    city: formString(form, "city"),
    service: formString(form, "service"),
    timeline: formString(form, "timeline"),
    notes: formString(form, "notes"),
    smsConsent: formString(form, "smsConsent"),
  });
  if (!parsed.success) return badRequest("Please fix the highlighted fields.", zodFieldErrors(parsed.error));

  const uploads = await validateUploads(formFiles(form, "photos"), UPLOAD_RULES.photo);
  if ("error" in uploads) return badRequest(uploads.error, { photos: uploads.error });

  try {
    const lead = await createLeadWithFiles({ ...parsed.data, type: "RESIDENTIAL" }, uploads.files, "PHOTO");
    after(() => notifyNewLead(lead));
    const urgent = parsed.data.service === "WATER_DAMAGE_RESTORATION" || parsed.data.timeline === "ASAP";
    return NextResponse.json({ ok: true, urgent }, { status: 201 });
  } catch (err) {
    console.error("[api/leads] failed to save lead", err);
    return NextResponse.json({ error: "We couldn't save your request. Please call us." }, { status: 500 });
  }
}
