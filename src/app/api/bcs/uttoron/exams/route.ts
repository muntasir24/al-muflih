import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsUttoronExamLogs,
  bcsUttoronRoutineEvents,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { computeBpscNetScore } from "@/lib/bcs/uttoron-fsrs";
import { loadBcsUttoronWorkspaceData } from "@/lib/bcs/uttoron-server";

const examLogSchema = z.object({
  routineEventId: z.string().uuid().nullable().optional(),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  examTitle: z.string().trim().min(2).max(240),
  examKind: z
    .enum([
      "daily_live_exam",
      "weekly_exam",
      "monthly_exam",
      "fortnightly_written",
      "book_practice_exam",
      "full_mock_200",
    ])
    .default("daily_live_exam"),
  totalQuestions: z.number().int().min(1).max(300).default(30),
  sureAttempted: z.number().int().min(0).max(300).default(0),
  sureCorrect: z.number().int().min(0).max(300).default(0),
  fiftyFiftyAttempted: z.number().int().min(0).max(300).default(0),
  fiftyFiftyCorrect: z.number().int().min(0).max(300).default(0),
  oneElimAttempted: z.number().int().min(0).max(300).default(0),
  oneElimCorrect: z.number().int().min(0).max(300).default(0),
  blindGuessAttempted: z.number().int().min(0).max(300).default(0),
  blindGuessCorrect: z.number().int().min(0).max(300).default(0),
  optionConfusionCount: z.number().int().min(0).max(200).default(0),
  unseenQuestionCount: z.number().int().min(0).max(200).default(0),
  sillyMisreadCount: z.number().int().min(0).max(200).default(0),
  confusionCardsCreated: z.number().int().min(0).max(200).default(0),
  reflectionNote: z.string().max(4000).nullable().optional(),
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

  const parsed = examLogSchema.safeParse(body);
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
  const todayLogical = getLogicalDateString(tz, cutoff, now);

  const d = parsed.data;
  const sureCor = Math.min(d.sureCorrect, d.sureAttempted);
  const fiftyCor = Math.min(d.fiftyFiftyCorrect, d.fiftyFiftyAttempted);
  const oneCor = Math.min(d.oneElimCorrect, d.oneElimAttempted);
  const blindCor = Math.min(d.blindGuessCorrect, d.blindGuessAttempted);

  const totalCorrect = sureCor + fiftyCor + oneCor + blindCor;
  const totalAttempted =
    d.sureAttempted +
    d.fiftyFiftyAttempted +
    d.oneElimAttempted +
    d.blindGuessAttempted;
  const totalWrong = Math.max(0, totalAttempted - totalCorrect);
  const netScore = computeBpscNetScore(totalCorrect, totalWrong);

  await db.insert(bcsUttoronExamLogs).values({
    userId: owner.userId,
    routineEventId: d.routineEventId ?? null,
    examDate: d.examDate ?? todayLogical,
    examTitle: d.examTitle,
    examKind: d.examKind,
    totalQuestions: d.totalQuestions,
    sureAttempted: d.sureAttempted,
    sureCorrect: sureCor,
    fiftyFiftyAttempted: d.fiftyFiftyAttempted,
    fiftyFiftyCorrect: fiftyCor,
    oneElimAttempted: d.oneElimAttempted,
    oneElimCorrect: oneCor,
    blindGuessAttempted: d.blindGuessAttempted,
    blindGuessCorrect: blindCor,
    optionConfusionCount: d.optionConfusionCount,
    unseenQuestionCount: d.unseenQuestionCount,
    sillyMisreadCount: d.sillyMisreadCount,
    confusionCardsCreated: d.confusionCardsCreated,
    netScore,
    reflectionNote: d.reflectionNote ?? null,
  });

  if (d.routineEventId) {
    await db
      .update(bcsUttoronRoutineEvents)
      .set({
        isCompleted: true,
        completedLogDate: todayLogical,
        updatedAt: now,
      })
      .where(
        and(
          eq(bcsUttoronRoutineEvents.id, d.routineEventId),
          eq(bcsUttoronRoutineEvents.userId, owner.userId)
        )
      );
  }

  const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
  return NextResponse.json({ netScore, workspace });
}
