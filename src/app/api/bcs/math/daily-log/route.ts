import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bcsMathDailyLogs } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const patchDailyZ = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sessionMode: z
    .enum(["weekday_60m", "friday_3h", "emergency_15m"])
    .optional(),
  dailyRole: z
    .enum([
      "math_core",
      "math_written",
      "ma_focus",
      "math_ma_mix",
      "friday_engine",
    ])
    .optional(),
  weekNumber: z.number().int().min(1).max(43).optional(),
  activeTopicTitle: z.string().max(300).nullable().optional(),
  warmupKind: z.enum(["fluency_bootcamp", "blank_sheet_formulas"]).optional(),
  warmupDrillsAnswered: z.number().int().min(0).max(500).optional(),
  warmupDrillsCorrect: z.number().int().min(0).max(500).optional(),
  formulasReviewedCount: z.number().int().min(0).max(100).optional(),
  warmupNote: z.string().max(300).nullable().optional(),
  block1Done: z.boolean().optional(),
  fadingStep1WorkedDone: z.boolean().optional(),
  fadingStep2Last1Done: z.boolean().optional(),
  fadingStep3Last2Done: z.boolean().optional(),
  fadingStep4ColdWrittenDone: z.boolean().optional(),
  videoCapRespected: z.boolean().optional(),
  block2Done: z.boolean().optional(),
  interleavedTargetCount: z.number().int().min(0).max(100).optional(),
  interleavedSolvedCount: z.number().int().min(0).max(100).optional(),
  interleavedDurationSecs: z.number().int().min(0).max(10800).optional(),
  noCalculatorHonored: z.boolean().optional(),
  writtenFiveMarkDone: z.boolean().optional(),
  block3Done: z.boolean().optional(),
  dueErrorsResolvedCount: z.number().int().min(0).max(100).optional(),
  newErrorsLoggedCount: z.number().int().min(0).max(100).optional(),
  formulaNotebookUpdated: z.boolean().optional(),
  block4Done: z.boolean().optional(),
  fridayErrorPurgeDone: z.boolean().optional(),
  fridayMockDone: z.boolean().optional(),
  fridayPostMortemDone: z.boolean().optional(),
  emergencyFormula10mDone: z.boolean().optional(),
  emergencyFiveMcq5mDone: z.boolean().optional(),
  reflectionNote: z.string().max(600).nullable().optional(),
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

  const parsed = patchDailyZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date();

  const insertValues: typeof bcsMathDailyLogs.$inferInsert = {
    userId: owner.userId,
    logDate: d.logDate,
    sessionMode: d.sessionMode ?? "weekday_60m",
    dailyRole: d.dailyRole ?? "math_core",
    weekNumber: d.weekNumber ?? 1,
    activeTopicTitle: d.activeTopicTitle ?? null,
    warmupKind: d.warmupKind ?? "fluency_bootcamp",
    warmupDrillsAnswered: d.warmupDrillsAnswered ?? 0,
    warmupDrillsCorrect: d.warmupDrillsCorrect ?? 0,
    formulasReviewedCount: d.formulasReviewedCount ?? 0,
    warmupNote: d.warmupNote ?? null,
    block1Done: d.block1Done ?? false,
    fadingStep1WorkedDone: d.fadingStep1WorkedDone ?? false,
    fadingStep2Last1Done: d.fadingStep2Last1Done ?? false,
    fadingStep3Last2Done: d.fadingStep3Last2Done ?? false,
    fadingStep4ColdWrittenDone: d.fadingStep4ColdWrittenDone ?? false,
    videoCapRespected: d.videoCapRespected ?? true,
    block2Done: d.block2Done ?? false,
    interleavedTargetCount: d.interleavedTargetCount ?? 8,
    interleavedSolvedCount: d.interleavedSolvedCount ?? 0,
    interleavedDurationSecs: d.interleavedDurationSecs ?? 0,
    noCalculatorHonored: d.noCalculatorHonored ?? true,
    writtenFiveMarkDone: d.writtenFiveMarkDone ?? false,
    block3Done: d.block3Done ?? false,
    dueErrorsResolvedCount: d.dueErrorsResolvedCount ?? 0,
    newErrorsLoggedCount: d.newErrorsLoggedCount ?? 0,
    formulaNotebookUpdated: d.formulaNotebookUpdated ?? false,
    block4Done: d.block4Done ?? false,
    fridayErrorPurgeDone: d.fridayErrorPurgeDone ?? false,
    fridayMockDone: d.fridayMockDone ?? false,
    fridayPostMortemDone: d.fridayPostMortemDone ?? false,
    emergencyFormula10mDone: d.emergencyFormula10mDone ?? false,
    emergencyFiveMcq5mDone: d.emergencyFiveMcq5mDone ?? false,
    reflectionNote: d.reflectionNote ?? null,
    updatedAt: now,
  };

  const updateSet: Record<string, unknown> = { updatedAt: now };
  const keys = Object.keys(d) as Array<keyof typeof d>;
  for (const key of keys) {
    if (key === "logDate") continue;
    if (d[key] !== undefined) {
      updateSet[key] = d[key];
    }
  }

  const [saved] = await db
    .insert(bcsMathDailyLogs)
    .values(insertValues)
    .onConflictDoUpdate({
      target: [bcsMathDailyLogs.userId, bcsMathDailyLogs.logDate],
      set: updateSet,
    })
    .returning();

  return NextResponse.json({ dailyLog: saved });
}
