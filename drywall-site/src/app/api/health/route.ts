import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Railway healthcheck: 200 only when PostgreSQL answers `SELECT 1`. */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", db: "connected" }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[health] database check failed", err instanceof Error ? err.message : err);
    return NextResponse.json({ status: "error", db: "unreachable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
