import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { loadBcsSpeakingWorkspaceData } from "@/lib/bcs/speaking-server";

export async function GET() {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settingsRow = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
      bcsVivaProfile: userSettings.bcsVivaProfile,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const data = await loadBcsSpeakingWorkspaceData(
    owner.userId,
    settingsRow[0]?.timezone ?? "Asia/Dhaka",
    settingsRow[0]?.dayCutoffHour ?? 4,
    settingsRow[0]?.bcsVivaProfile
  );

  return NextResponse.json(data);
}
