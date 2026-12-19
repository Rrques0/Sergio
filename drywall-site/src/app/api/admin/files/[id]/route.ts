import { NextResponse } from "next/server";
import { requireApi } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { openUpload } from "@/lib/storage";

export const runtime = "nodejs";

/** Streams a customer photo or builder plan to signed-in staff only. Crew can only see files for leads that became jobs. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApi(request, "viewFiles");
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const file = await prisma.leadFile.findUnique({ where: { id }, include: { lead: { select: { job: { select: { id: true } } } } } });
  if (!file) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (auth.session.role === "CREW" && !file.lead.job) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const opened = await openUpload(file.storedName);
  if (!opened) return NextResponse.json({ error: "File is missing from storage." }, { status: 404 });

  const download = new URL(request.url).searchParams.get("download") === "1";
  const safeName = file.originalName.replace(/["\\\r\n]/g, "_");
  // Type comes from magic-byte sniffing at upload; nosniff stops the browser from guessing otherwise.
  const headers: Record<string, string> = {
    "Content-Type": file.mimeType,
    "Content-Length": String(opened.size),
    "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  return new Response(opened.stream, { headers });
}
