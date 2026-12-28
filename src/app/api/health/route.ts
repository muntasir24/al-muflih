import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getEnvStatus } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const env = getEnvStatus();

  if (!env.databaseUrl) {
    return NextResponse.json(
      {
        status: "setup_required",
        database: "not_configured",
        env,
        hint: "Paste your Neon DATABASE_URL inside .env.local (see SETUP.md).",
      },
      { status: 503 }
    );
  }

  try {
    const result = await db.execute(sql`
      SELECT count(*)::int AS table_count
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `);
    const tableCount = Number(result.rows?.[0]?.table_count ?? 0);

    return NextResponse.json({
      status: "ok",
      database: "connected",
      publicTables: tableCount,
      expectedTables: 24,
      schemaReady: tableCount === 24,
      env,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        message,
      },
      { status: 500 }
    );
  }
}
