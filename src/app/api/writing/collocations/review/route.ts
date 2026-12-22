import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, writingCollocationCards } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import {
  hydrateFsrsState,
  normalizeDesiredRetention,
  scheduleFsrsReview,
  type FsrsRating,
} from "@/lib/exams/fsrs";
import { syncDailyStudyScore } from "@/lib/syllabus/server";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    cardId?: string;
    rating?: FsrsRating;
  };

  if (
    !body.cardId ||
    !body.rating ||
    !["again", "hard", "good", "easy"].includes(body.rating)
  ) {
    return NextResponse.json(
      { error: "Valid cardId and FSRS rating are required." },
      { status: 400 }
    );
  }

  const [cardRows, settingsRows] = await Promise.all([
    db
      .select()
      .from(writingCollocationCards)
      .where(
        and(
          eq(writingCollocationCards.id, body.cardId),
          eq(writingCollocationCards.userId, owner.userId)
        )
      )
      .limit(1),
    db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
        writingSettings: userSettings.writingSettings,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1),
  ]);

  const card = cardRows[0];
  if (!card) {
    return NextResponse.json({ error: "Card not found." }, { status: 404 });
  }

  const settings = settingsRows[0];
  const todayLogical = getLogicalDateString(
    settings?.timezone ?? "Asia/Dhaka",
    settings?.dayCutoffHour ?? 4
  );
  const dr = normalizeDesiredRetention(
    settings?.writingSettings?.desiredRetention
  );

  const hydrated = hydrateFsrsState({
    fsrsState: card.fsrsState,
    fsrsStability: card.fsrsStability,
    fsrsDifficulty: card.fsrsDifficulty,
    fsrsReps: card.fsrsReps,
    fsrsLapses: card.fsrsLapses,
    fsrsLastReview: card.fsrsLastReview,
    nextReviewAt: card.nextReviewAt,
    srIntervalDays: card.srIntervalDays,
  });

  const now = new Date();
  const next = scheduleFsrsReview(hydrated, body.rating, dr, now);

  const [updated] = await db
    .update(writingCollocationCards)
    .set({
      fsrsState: next.state,
      fsrsStability: next.stability,
      fsrsDifficulty: next.difficulty,
      fsrsReps: next.reps,
      fsrsLapses: next.lapses,
      srIntervalDays: next.intervalDays,
      fsrsLastReview: now,
      nextReviewAt: next.nextReviewAt ? new Date(next.nextReviewAt) : now,
      updatedAt: now,
    })
    .where(eq(writingCollocationCards.id, card.id))
    .returning();

  await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

  return NextResponse.json({
    ok: true,
    card: {
      ...updated,
      fsrsLastReview: updated.fsrsLastReview
        ? updated.fsrsLastReview.toISOString()
        : null,
      nextReviewAt: updated.nextReviewAt
        ? updated.nextReviewAt.toISOString()
        : null,
      createdAt: updated.createdAt.toISOString(),
    },
  });
}
