import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { seedNewspaperDemoData } from "@/lib/bcs/newspaper-demo-seed";

export async function POST() {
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

  const summary = await seedNewspaperDemoData(
    owner.userId,
    settingsRow[0]?.timezone ?? "Asia/Dhaka",
    settingsRow[0]?.dayCutoffHour ?? 4
  );

  return NextResponse.json({ seeded: true, ...summary }, { status: 201 });
}
