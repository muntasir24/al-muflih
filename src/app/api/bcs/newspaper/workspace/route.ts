import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { loadBcsNewspaperWorkspaceData } from "@/lib/bcs/newspaper-server";

export async function GET() {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settingsRow = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const data = await loadBcsNewspaperWorkspaceData(
    owner.userId,
    settingsRow[0]?.timezone ?? "Asia/Dhaka",
    settingsRow[0]?.dayCutoffHour ?? 4
  );

  return NextResponse.json(data);
}
