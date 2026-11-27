import { NextResponse } from "next/server";
import { environment } from "@/config/env";
import { log } from "@/server/log";
import { wrongDatabase } from "@/server/startup";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };
const unavailable = (message: string) => NextResponse.json({ error: { code: "UNAVAILABLE", message } }, { status: 503, headers });

/** For monitoring: is the portal up, with the right database? Also says which build is running. */
export async function GET() {
  try {
    if (await wrongDatabase()) return unavailable("The database does not belong to this environment.");
    return NextResponse.json({ data: { status: "ok", database: "ok", environment: environment(), release: process.env.APP_RELEASE || "local" } }, { headers });
  } catch (e) {
    log.error("health.failed", { cause: e instanceof Error ? e.message : String(e) });
    return unavailable("The database is not available.");
  }
}
