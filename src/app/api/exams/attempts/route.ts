import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  mcqAttemptAnswers,
  mcqExamAttempts,
  syllabusMcqs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncExamActivityToDailyScore } from "@/lib/exams/server";
import {
  hydrateFsrsState,
  normalizeDesiredRetention,
  scheduleFsrsReview,
} from "@/lib/exams/fsrs";
import type { ExamMode, OptionKey } from "@/lib/exams/types";

interface SubmittedAnswer {
  mcqId: string;
  selectedOption: OptionKey | null;
  guessed?: boolean;
}

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      nodeId?: string | null;
      scopeLabel?: string;
      mode?: ExamMode;
      marksPerQuestion?: number;
      negativeMark?: number;
      durationSeconds?: number;
      answers?: SubmittedAnswer[];
    };

    const answers = Array.isArray(body.answers) ? body.answers : [];
    if (answers.length === 0) {
      return NextResponse.json(
        { error: "No answers submitted." },
        { status: 400 }
      );
    }

    const mcqIds = Array.from(new Set(answers.map((a) => a.mcqId)));
    const mcqRows = await db
      .select()
      .from(syllabusMcqs)
      .where(
        and(
          eq(syllabusMcqs.userId, owner.userId),
          inArray(syllabusMcqs.id, mcqIds)
        )
      );
    const mcqMap = new Map(mcqRows.map((m) => [m.id, m]));

    const marksPerQuestion = Math.max(0.25, Number(body.marksPerQuestion) || 1);
    const negativeMark = Math.max(0, Number(body.negativeMark) || 0);
    const durationSeconds = Math.max(0, Math.round(Number(body.durationSeconds) || 0));

    const [settings] = await db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
        fsrsDesiredRetention: userSettings.fsrsDesiredRetention,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1);

    const desiredRetention = normalizeDesiredRetention(settings?.fsrsDesiredRetention);
    const todayLogical = getLogicalDateString(
      settings?.timezone ?? "Asia/Dhaka",
      settings?.dayCutoffHour ?? 4
    );

    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    const now = new Date();

    const gradedItems: Array<{
      mcqId: string;
      selectedOption: OptionKey | null;
      correctOption: OptionKey;
      isCorrect: boolean;
      newWeight: number;
    }> = [];

    for (const ans of answers) {
      const mcq = mcqMap.get(ans.mcqId);
      if (!mcq) continue;
      const correctOpt = mcq.correctOption as OptionKey;
      const selected = ans.selectedOption ?? null;

      if (!selected) {
        skippedCount += 1;
        gradedItems.push({
          mcqId: mcq.id,
          selectedOption: null,
          correctOption: correctOpt,
          isCorrect: false,
          newWeight: mcq.mistakeWeight,
        });
        continue;
      }

      const isCorrect = selected === correctOpt;
      let nextWeight = mcq.mistakeWeight;
      let nextConsecutive = mcq.consecutiveCorrect;
      let nextWrong = mcq.timesWrong;
      let nextLastMissed = mcq.lastMissedAt;
      let nextSrInterval = mcq.srIntervalDays ?? 0;
      let nextReviewAt = mcq.nextReviewAt;
      let nextFsrsState = mcq.fsrsState ?? 0;
      let nextFsrsStability = mcq.fsrsStability ?? 0;
      let nextFsrsDifficulty = mcq.fsrsDifficulty ?? 0;
      let nextFsrsReps = mcq.fsrsReps ?? 0;
      let nextFsrsLapses = mcq.fsrsLapses ?? 0;
      let nextFsrsLastReview = mcq.fsrsLastReview;

      const wasInSrs = mcq.mistakeWeight > 0 || (mcq.fsrsState ?? 0) > 0;

      if (isCorrect) {
        correctCount += 1;
        nextConsecutive += 1;
        if (wasInSrs) {
          const rating = ans.guessed ? "hard" : "good";
          const scheduled = scheduleFsrsReview(
            hydrateFsrsState(mcq),
            rating,
            desiredRetention,
            now
          );
          nextFsrsState = scheduled.state;
          nextFsrsStability = scheduled.stability;
          nextFsrsDifficulty = scheduled.difficulty;
          nextFsrsReps = scheduled.reps;
          nextFsrsLapses = scheduled.lapses;
          nextFsrsLastReview = now;
          nextSrInterval = scheduled.intervalDays;
          nextReviewAt = scheduled.nextReviewAt ? new Date(scheduled.nextReviewAt) : null;
          // Cool down mistakeWeight smoothly to 1 (keeps active FSRS review until explicitly mastered)
          nextWeight =
            nextConsecutive >= 2
              ? Math.max(1, mcq.mistakeWeight - 3)
              : Math.max(1, mcq.mistakeWeight - 1);
        }
      } else {
        wrongCount += 1;
        nextWrong += 1;
        nextConsecutive = 0;
        nextWeight = mcq.mistakeWeight + 3;
        nextLastMissed = now;
        const scheduled = scheduleFsrsReview(
          hydrateFsrsState(mcq),
          "again",
          desiredRetention,
          now
        );
        nextFsrsState = scheduled.state;
        nextFsrsStability = scheduled.stability;
        nextFsrsDifficulty = scheduled.difficulty;
        nextFsrsReps = scheduled.reps;
        nextFsrsLapses = scheduled.lapses;
        nextFsrsLastReview = now;
        nextSrInterval = scheduled.intervalDays;
        nextReviewAt = scheduled.nextReviewAt ? new Date(scheduled.nextReviewAt) : null;
      }

      await db
        .update(syllabusMcqs)
        .set({
          timesAttempted: mcq.timesAttempted + 1,
          timesWrong: nextWrong,
          consecutiveCorrect: nextConsecutive,
          mistakeWeight: nextWeight,
          lastMissedAt: nextLastMissed,
          srIntervalDays: nextSrInterval,
          nextReviewAt,
          fsrsState: nextFsrsState,
          fsrsStability: nextFsrsStability,
          fsrsDifficulty: nextFsrsDifficulty,
          fsrsReps: nextFsrsReps,
          fsrsLapses: nextFsrsLapses,
          fsrsLastReview: nextFsrsLastReview,
          updatedAt: now,
        })
        .where(eq(syllabusMcqs.id, mcq.id));

      gradedItems.push({
        mcqId: mcq.id,
        selectedOption: selected,
        correctOption: correctOpt,
        isCorrect,
        newWeight: nextWeight,
      });
    }

    const totalQuestions = gradedItems.length;
    const maxScore = Math.round(totalQuestions * marksPerQuestion * 100) / 100;
    const score =
      Math.round(
        (correctCount * marksPerQuestion - wrongCount * negativeMark) * 100
      ) / 100;

    const [attempt] = await db
      .insert(mcqExamAttempts)
      .values({
        userId: owner.userId,
        nodeId: body.nodeId ?? null,
        scopeLabel: body.scopeLabel?.trim() || "Custom Exam",
        mode:
          body.mode === "mistakes" || body.mode === "smart_mix"
            ? body.mode
            : "all",
        totalQuestions,
        marksPerQuestion,
        negativeMark,
        score,
        maxScore,
        correctCount,
        wrongCount,
        skippedCount,
        durationSeconds,
        attemptDate: todayLogical,
      })
      .returning();

    if (gradedItems.length > 0) {
      await db.insert(mcqAttemptAnswers).values(
        gradedItems.map((g) => ({
          userId: owner.userId,
          attemptId: attempt.id,
          mcqId: g.mcqId,
          selectedOption: g.selectedOption,
          isCorrect: g.isCorrect,
        }))
      );
    }

    // Feed exam activity directly into Study Heatmap & Rating Chart
    await syncExamActivityToDailyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      attempt: {
        ...attempt,
        createdAt: attempt.createdAt.toISOString(),
      },
      gradedItems,
    });
  } catch (err) {
    console.error("Failed to submit exam attempt:", err);
    return NextResponse.json(
      { error: "Failed to grade and save exam attempt." },
      { status: 500 }
    );
  }
}
