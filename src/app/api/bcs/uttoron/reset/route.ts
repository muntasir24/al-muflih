import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsUttoronCards,
  bcsUttoronDailyLogs,
  bcsUttoronExamLogs,
  bcsUttoronLectureProgress,
  bcsUttoronRevlogs,
  bcsUttoronRoutineEvents,
  bcsUttoronStagingCards,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { ensureUserPart1RoutineSeeded } from "@/lib/bcs/uttoron-server";
import { invalidateUttoronWarmCache } from "@/lib/bcs/warm-cache";

const resetSchema = z.object({
  scope: z.enum(["today", "all"]),
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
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
  const targetDate =
    parsed.data.logDate ?? getLogicalDateString(tz, cutoff, new Date());

  if (parsed.data.scope === "today") {
    await db
      .delete(bcsUttoronDailyLogs)
      .where(
        and(
          eq(bcsUttoronDailyLogs.userId, owner.userId),
          eq(bcsUttoronDailyLogs.logDate, targetDate)
        )
      );
    return NextResponse.json({ reset: "today", logDate: targetDate });
  }

  await Promise.all([
    db
      .delete(bcsUttoronRevlogs)
      .where(eq(bcsUttoronRevlogs.userId, owner.userId)),
    db
      .delete(bcsUttoronCards)
      .where(eq(bcsUttoronCards.userId, owner.userId)),
    db
      .delete(bcsUttoronStagingCards)
      .where(eq(bcsUttoronStagingCards.userId, owner.userId)),
    db
      .delete(bcsUttoronLectureProgress)
      .where(eq(bcsUttoronLectureProgress.userId, owner.userId)),
    db
      .delete(bcsUttoronRoutineEvents)
      .where(eq(bcsUttoronRoutineEvents.userId, owner.userId)),
    db
      .delete(bcsUttoronExamLogs)
      .where(eq(bcsUttoronExamLogs.userId, owner.userId)),
    db
      .delete(bcsUttoronDailyLogs)
      .where(eq(bcsUttoronDailyLogs.userId, owner.userId)),
  ]);

  invalidateUttoronWarmCache(owner.userId);
  await ensureUserPart1RoutineSeeded(owner.userId);
  return NextResponse.json({ reset: "all" });
}
