import { NextResponse } from "next/server";

import { dbQuery } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    await dbQuery("SELECT 1");
    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("[health] database check failed", error);
    return NextResponse.json({ status: "degraded" }, { status: 503 });
  }
}
