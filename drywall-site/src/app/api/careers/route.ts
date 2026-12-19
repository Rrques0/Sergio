import { NextResponse } from "next/server";
import { badRequest, formString, isLikelySpam, limitOrNull, zodFieldErrors } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { applicantSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const limited = limitOrNull(request, "careers", 4, 10 * 60 * 1000);
  if (limited) return limited;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return badRequest("Please submit the form again.");
  }
  if (isLikelySpam(form)) return NextResponse.json({ ok: true });

  const parsed = applicantSchema.safeParse({
    name: formString(form, "name"),
    phone: formString(form, "phone"),
    role: formString(form, "role"),
    yearsExperience: formString(form, "yearsExperience"),
    ownTools: formString(form, "ownTools"),
    notes: formString(form, "notes"),
  });
  if (!parsed.success) return badRequest("Please fix the highlighted fields.", zodFieldErrors(parsed.error));

  try {
    await prisma.applicant.create({ data: parsed.data });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[api/careers] failed to save applicant", err);
    return NextResponse.json({ error: "We couldn't save your application. Please call us." }, { status: 500 });
  }
}
