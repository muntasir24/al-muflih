import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsVocabCards,
  bcsVocabDailyLogs,
  bcsVocabRevlogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import {
  CardState,
  clampClientReviewTimestamp,
  getStudyDayNumber,
  type RatingValue,
} from "@/lib/bcs/fsrs6";
import { computeNeedsLeechRepair } from "@/lib/bcs/synergy-governor";
import {
  cardRowToFsrsCard,
  createDeterministicLoadBalancer,
  ensureUserVocabPreset,
  getCardDueHistogram,
  toScheduler,
} from "@/lib/bcs/vocab-server";

const reviewSchema = z.object({
  cardId: z.string().uuid(),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  durationMs: z.number().int().min(0).max(60000).optional(),
  expectedReps: z.number().int().min(0).optional(),
  reviewedAtClient: z.string().optional(),
});

const LEECH_SURGERY_LAPSE_THRESHOLD = 4;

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

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { cardId, rating, durationMs, expectedReps, reviewedAtClient } =
    parsed.data;

  const [cardRows, settingsRows, preset] = await Promise.all([
    db
      .select()
      .from(bcsVocabCards)
      .where(
        and(eq(bcsVocabCards.id, cardId), eq(bcsVocabCards.userId, owner.userId))
      )
      .limit(1),
    db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1),
    ensureUserVocabPreset(owner.userId),
  ]);

  const cardRow = cardRows[0];
  if (!cardRow) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  const serverNow = new Date();
  if (
    (expectedReps !== undefined && cardRow.reps !== expectedReps) ||
    (cardRow.lastReviewAt !== null &&
      serverNow.getTime() - cardRow.lastReviewAt.getTime() < 1000)
  ) {
    return NextResponse.json(
      {
        error: "Card already reviewed; refreshing queue.",
        alreadyReviewed: true,
      },
      { status: 409 }
    );
  }

  const timezone = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const rolloverHour = settingsRows[0]?.dayCutoffHour ?? 4;
  const now = clampClientReviewTimestamp(
    reviewedAtClient,
    serverNow,
    cardRow.lastReviewAt
  );
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

  const dueHistogram = await getCardDueHistogram(owner.userId, todayStudyDay);

  // Deterministic Load Balancer: matches button preview intervals 1:1 while avoiding due spikes
  const scheduler = toScheduler(
    preset,
    timezone,
    rolloverHour,
    createDeterministicLoadBalancer(dueHistogram, todayStudyDay)
  );

  const fsrsCard = cardRowToFsrsCard(cardRow);
  const outcome = scheduler.review(
    fsrsCard,
    rating as RatingValue,
    now,
    durationMs
  );

  const nextNeedsLeechSurgery = computeNeedsLeechRepair({
    currentNeedsRepair: cardRow.needsLeechSurgery,
    prevLapses: cardRow.lapses,
    nextLapses: outcome.card.lapses,
    leechThreshold: LEECH_SURGERY_LAPSE_THRESHOLD,
  });

  const isFirstLearning = cardRow.state === CardState.New;
  const durationSecs = durationMs ? Math.round(durationMs / 1000) : 8;

  const updatedCard = await db
    .update(bcsVocabCards)
    .set({
      state: outcome.card.state,
      step: outcome.card.step,
      stability: outcome.card.stability,
      difficulty: outcome.card.difficulty,
      dueAt: outcome.card.dueAt,
      dueStudyDay: outcome.card.dueStudyDay,
      lastReviewAt: outcome.card.lastReviewAt,
      scheduledDays: outcome.card.scheduledDays,
      reps: outcome.card.reps,
      lapses: outcome.card.lapses,
      leeched: outcome.card.leeched,
      needsLeechSurgery: nextNeedsLeechSurgery,
      updatedAt: now,
    })
    .where(
      and(
        eq(bcsVocabCards.id, cardRow.id),
        eq(bcsVocabCards.reps, cardRow.reps)
      )
    )
    .returning({ id: bcsVocabCards.id });

  if (!updatedCard[0]) {
    return NextResponse.json(
      {
        error: "Card already reviewed; refreshing queue.",
        alreadyReviewed: true,
      },
      { status: 409 }
    );
  }

  const existingDailyRows = await db
    .select()
    .from(bcsVocabDailyLogs)
    .where(
      and(
        eq(bcsVocabDailyLogs.userId, owner.userId),
        eq(bcsVocabDailyLogs.logDate, todayLogical)
      )
    )
    .limit(1);

  const existingDaily = existingDailyRows[0];

  await Promise.all([
    // Sibling burying: bury other cards of the same note until tomorrow
    db
      .update(bcsVocabCards)
      .set({
        buriedUntilStudyDay: todayStudyDay + 1,
        updatedAt: now,
      })
      .where(
        and(
          eq(bcsVocabCards.userId, owner.userId),
          eq(bcsVocabCards.noteId, cardRow.noteId),
          ne(bcsVocabCards.id, cardRow.id)
        )
      ),

    db.insert(bcsVocabRevlogs).values({
      userId: owner.userId,
      cardId: cardRow.id,
      noteId: cardRow.noteId,
      reviewedAt: now,
      logDate: todayLogical,
      rating,
      stateBefore: cardRow.state,
      stepBefore: cardRow.step,
      dueAtBefore: cardRow.dueAt,
      dueStudyDayBefore: cardRow.dueStudyDay,
      lastReviewAtBefore: cardRow.lastReviewAt,
      scheduledDaysBefore: cardRow.scheduledDays,
      repsBefore: cardRow.reps,
      lapsesBefore: cardRow.lapses,
      leechedBefore: cardRow.leeched,
      needsLeechSurgeryBefore: cardRow.needsLeechSurgery,
      elapsedDays: outcome.revlog.elapsedDays,
      scheduledDays: outcome.scheduledDays,
      scheduledSecs: outcome.scheduledSecs,
      stabilityBefore: cardRow.stability,
      difficultyBefore: cardRow.difficulty,
      stabilityAfter: outcome.revlog.stabilityAfter,
      difficultyAfter: outcome.revlog.difficultyAfter,
      reviewDurationMs: durationMs ?? null,
    }),

    existingDaily
      ? db
          .update(bcsVocabDailyLogs)
          .set({
            reviewsCompleted: existingDaily.reviewsCompleted + 1,
            newCardsLearned:
              existingDaily.newCardsLearned + (isFirstLearning ? 1 : 0),
            srsDurationSecs: existingDaily.srsDurationSecs + durationSecs,
            updatedAt: now,
          })
          .where(eq(bcsVocabDailyLogs.id, existingDaily.id))
      : db.insert(bcsVocabDailyLogs).values({
          userId: owner.userId,
          logDate: todayLogical,
          reviewsCompleted: 1,
          newCardsLearned: isFirstLearning ? 1 : 0,
          srsDurationSecs: durationSecs,
          updatedAt: now,
        }),
  ]);

  return NextResponse.json({
    ok: true,
    scheduledDays: outcome.scheduledDays,
    scheduledSecs: outcome.scheduledSecs,
    needsLeechSurgery: nextNeedsLeechSurgery,
  });
}
