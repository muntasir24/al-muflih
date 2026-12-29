import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { loadBcsConstitutionWorkspaceData } from "@/lib/bcs/constitution-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settingsRows = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;

  const payload = await loadBcsConstitutionWorkspaceData(
    owner.userId,
    tz,
    cutoff
  );
  return NextResponse.json(payload);
}
