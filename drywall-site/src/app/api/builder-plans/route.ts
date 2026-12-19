import { after, NextResponse } from "next/server";
import { badRequest, formFiles, formString, isLikelySpam, limitOrNull, zodFieldErrors } from "@/lib/http";
import { UPLOAD_RULES, validateUploads } from "@/lib/storage";
import { builderPlanSchema } from "@/lib/validation";
import { createLeadWithFiles, notifyNewLead } from "@/server/leads";

export const runtime = "nodejs";

/** Builder / GC / restoration plan upload → Builder lead with PDF plans on the volume. */
export async function POST(request: Request) {
  const limited = limitOrNull(request, "builder-plans", 5, 10 * 60 * 1000);
  if (limited) return limited;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return badRequest("Please submit the form again.");
  }
  if (isLikelySpam(form)) return NextResponse.json({ ok: true });

  const parsed = builderPlanSchema.safeParse({
    name: formString(form, "name"),
    companyName: formString(form, "companyName"),
    phone: formString(form, "phone"),
    email: formString(form, "email"),
    projectName: formString(form, "projectName"),
    city: formString(form, "city"),
    service: formString(form, "service"),
    timeline: formString(form, "timeline"),
    notes: formString(form, "notes"),
  });
  if (!parsed.success) return badRequest("Please fix the highlighted fields.", zodFieldErrors(parsed.error));

  const uploads = await validateUploads(formFiles(form, "plans"), UPLOAD_RULES.plan);
  if ("error" in uploads) return badRequest(uploads.error, { plans: uploads.error });

  try {
    const lead = await createLeadWithFiles({ ...parsed.data, type: "BUILDER", smsConsent: false }, uploads.files, "PLAN");
    after(() => notifyNewLead(lead));
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[api/builder-plans] failed to save lead", err);
    return NextResponse.json({ error: "We couldn't save your plans. Please call us." }, { status: 500 });
  }
}
