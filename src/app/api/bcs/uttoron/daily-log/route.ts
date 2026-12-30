import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsUttoronDailyLogs, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";

const dailyPatchSchema = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dayMode: z
    .enum([
      "recorded_pipeline",
      "exam_confusion_autopsy",
      "ramadan_morning",
      "emergency_due_only",
    ])
    .optional(),
  activeLectureCode: z.string().trim().min(2).max(24).optional(),
  preExamPracticeCount: z.number().int().min(0).max(500).optional(),
  incrementPreExamPractice: z.number().int().min(1).max(20).optional(),
  stepFsrsDone: z.boolean().optional(),
  stepLecturePipelineDone: z.boolean().optional(),
  stepConfusionHarvestDone: z.boolean().optional(),
  dailyNote: z.string().max(4000).nullable().optional(),
});

export async function PATCH(request: NextRequest) {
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

  const parsed = dailyPatchSchema.safeParse(body);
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
  const now = new Date();
  const logDate = parsed.data.logDate ?? getLogicalDateString(tz, cutoff, now);

  const existing = await db
    .select()
    .from(bcsUttoronDailyLogs)
    .where(
      and(
        eq(bcsUttoronDailyLogs.userId, owner.userId),
        eq(bcsUttoronDailyLogs.logDate, logDate)
      )
    )
    .limit(1);

  const d = parsed.data;
  if (existing[0]) {
    const updateSet: Record<string, unknown> = { updatedAt: now };
    if (d.dayMode !== undefined) updateSet.dayMode = d.dayMode;
    if (d.activeLectureCode !== undefined)
      updateSet.activeLectureCode = d.activeLectureCode;
    if (d.preExamPracticeCount !== undefined)
      updateSet.preExamPracticeCount = d.preExamPracticeCount;
    if (d.incrementPreExamPractice !== undefined)
      updateSet.preExamPracticeCount =
        existing[0].preExamPracticeCount + d.incrementPreExamPractice;
    if (d.stepFsrsDone !== undefined) updateSet.stepFsrsDone = d.stepFsrsDone;
    if (d.stepLecturePipelineDone !== undefined)
      updateSet.stepLecturePipelineDone = d.stepLecturePipelineDone;
    if (d.stepConfusionHarvestDone !== undefined)
      updateSet.stepConfusionHarvestDone = d.stepConfusionHarvestDone;
    if (d.dailyNote !== undefined) updateSet.dailyNote = d.dailyNote;

    const [updated] = await db
      .update(bcsUttoronDailyLogs)
      .set(updateSet)
      .where(eq(bcsUttoronDailyLogs.id, existing[0].id))
      .returning();

    return NextResponse.json({ dailyLog: updated });
  }

  const [inserted] = await db
    .insert(bcsUttoronDailyLogs)
    .values({
      userId: owner.userId,
      logDate,
      dayMode: d.dayMode ?? "recorded_pipeline",
      activeLectureCode: d.activeLectureCode ?? "BLIT-01",
      preExamPracticeCount:
        d.preExamPracticeCount ?? d.incrementPreExamPractice ?? 0,
      stepFsrsDone: d.stepFsrsDone ?? false,
      stepLecturePipelineDone: d.stepLecturePipelineDone ?? false,
      stepConfusionHarvestDone: d.stepConfusionHarvestDone ?? false,
      dailyNote: d.dailyNote ?? null,
      updatedAt: now,
    })
    .returning();

  return NextResponse.json({ dailyLog: inserted });
}
