import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { syllabusMcqs, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { syncExamActivityToDailyScore } from "@/lib/exams/server";
import {
  hydrateFsrsState,
  normalizeDesiredRetention,
  scheduleFsrsReview,
  type FsrsRating,
} from "@/lib/exams/fsrs";

const VALID_RATINGS = new Set<FsrsRating>(["again", "hard", "good", "easy"]);

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = (await request.json()) as { rating?: FsrsRating };
    const rating = body.rating;
    if (!rating || !VALID_RATINGS.has(rating)) {
      return NextResponse.json(
        { error: "Invalid FSRS rating. Expected again | hard | good | easy." },
        { status: 400 }
      );
    }

    const [[mcq], [settings]] = await Promise.all([
      db
        .select()
        .from(syllabusMcqs)
        .where(and(eq(syllabusMcqs.id, id), eq(syllabusMcqs.userId, owner.userId)))
        .limit(1),
      db
        .select({
          timezone: userSettings.timezone,
          dayCutoffHour: userSettings.dayCutoffHour,
          fsrsDesiredRetention: userSettings.fsrsDesiredRetention,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, owner.userId))
        .limit(1),
    ]);

    if (!mcq) {
      return NextResponse.json({ error: "MCQ not found." }, { status: 404 });
    }

    const now = new Date();
    const desiredRetention = normalizeDesiredRetention(settings?.fsrsDesiredRetention);
    const scheduled = scheduleFsrsReview(
      hydrateFsrsState(mcq),
      rating,
      desiredRetention,
      now
    );

    const isAgain = rating === "again";
    const nextWeight = isAgain
      ? Math.max(3, mcq.mistakeWeight + 3)
      : Math.max(1, mcq.mistakeWeight - (rating === "easy" ? 2 : 1));

    const [updated] = await db
      .update(syllabusMcqs)
      .set({
        timesAttempted: mcq.timesAttempted + 1,
        timesWrong: isAgain ? mcq.timesWrong + 1 : mcq.timesWrong,
        consecutiveCorrect: isAgain ? 0 : mcq.consecutiveCorrect + 1,
        mistakeWeight: nextWeight,
        lastMissedAt: isAgain ? now : mcq.lastMissedAt,
        srIntervalDays: scheduled.intervalDays,
        nextReviewAt: scheduled.nextReviewAt ? new Date(scheduled.nextReviewAt) : null,
        fsrsState: scheduled.state,
        fsrsStability: scheduled.stability,
        fsrsDifficulty: scheduled.difficulty,
        fsrsReps: scheduled.reps,
        fsrsLapses: scheduled.lapses,
        fsrsLastReview: now,
        updatedAt: now,
      })
      .where(and(eq(syllabusMcqs.id, id), eq(syllabusMcqs.userId, owner.userId)))
      .returning();

    const todayLogical = getLogicalDateString(
      settings?.timezone ?? "Asia/Dhaka",
      settings?.dayCutoffHour ?? 4
    );
    await syncExamActivityToDailyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      scheduled,
      mcq: {
        id: updated.id,
        mistakeWeight: updated.mistakeWeight,
        srIntervalDays: updated.srIntervalDays,
        nextReviewAt: updated.nextReviewAt?.toISOString() ?? null,
        fsrsState: updated.fsrsState,
        fsrsStability: updated.fsrsStability,
        fsrsDifficulty: updated.fsrsDifficulty,
        fsrsReps: updated.fsrsReps,
        fsrsLapses: updated.fsrsLapses,
        fsrsLastReview: updated.fsrsLastReview?.toISOString() ?? null,
      },
    });
  } catch (err) {
    console.error("FSRS review failed:", err);
    return NextResponse.json(
      { error: "Failed to record FSRS review." },
      { status: 500 }
    );
  }
}
