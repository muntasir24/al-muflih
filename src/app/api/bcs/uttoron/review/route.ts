import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsUttoronCards,
  bcsUttoronDailyLogs,
  bcsUttoronRevlogs,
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
  buildUttoronSchedulers,
  createUttoronExamAwareLoadBalancer,
  getSchedulerForTier,
  uttoronCardRowToFsrsCard,
} from "@/lib/bcs/uttoron-fsrs";
import {
  buildUttoronLoadBalancerMaps,
  ensureUserUttoronPreset,
  loadBcsUttoronWorkspaceData,
} from "@/lib/bcs/uttoron-server";

const reviewSchema = z.object({
  cardId: z.string().uuid(),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  durationMs: z.number().int().min(0).max(120000).optional(),
  expectedReps: z.number().int().min(0).optional(),
  reviewedAtClient: z.string().optional(),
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
      .from(bcsUttoronCards)
      .where(
        and(
          eq(bcsUttoronCards.id, cardId),
          eq(bcsUttoronCards.userId, owner.userId)
        )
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
    ensureUserUttoronPreset(owner.userId),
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

  const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;
  const now = clampClientReviewTimestamp(
    reviewedAtClient,
    serverNow,
    cardRow.lastReviewAt
  );
  const todayLogical = getLogicalDateString(tz, cutoff, now);
  const todayStudyDay = getStudyDayNumber(now, tz, cutoff);

  const { dueHistogram, dayWeightMap } = await buildUttoronLoadBalancerMaps(
    owner.userId,
    preset,
    tz,
    cutoff,
    todayStudyDay
  );
  const loadBalancer = createUttoronExamAwareLoadBalancer(
    dueHistogram,
    dayWeightMap,
    todayStudyDay,
    preset.easyDayWeights?.fri ?? 0.5,
    preset.easyDayWeights?.sat ?? 1.0
  );

  const schedulers = buildUttoronSchedulers(preset, tz, cutoff, loadBalancer);
  const scheduler = getSchedulerForTier(schedulers, cardRow.presetTier);

  const beforeCard = uttoronCardRowToFsrsCard(cardRow);
  const outcome = scheduler.review(
    beforeCard,
    rating as RatingValue,
    now,
    durationMs
  );
  const nextCard = outcome.card;

  const leechThreshold =
    cardRow.presetTier === "confusion_90"
      ? preset.leechThresholdConfusion
      : preset.leechThresholdCore;
  const needsLeechRepair = computeNeedsLeechRepair({
    currentNeedsRepair: cardRow.needsLeechRepair,
    prevLapses: cardRow.lapses,
    nextLapses: nextCard.lapses,
    leechThreshold,
  });

  const updatedCard = await db
    .update(bcsUttoronCards)
    .set({
      state: nextCard.state,
      step: nextCard.step,
      stability: nextCard.stability,
      difficulty: nextCard.difficulty,
      dueAt: nextCard.dueAt,
      dueStudyDay: nextCard.dueStudyDay,
      lastReviewAt: nextCard.lastReviewAt,
      scheduledDays: nextCard.scheduledDays,
      reps: nextCard.reps,
      lapses: nextCard.lapses,
      leeched: nextCard.leeched,
      needsLeechRepair,
      updatedAt: now,
    })
    .where(
      and(
        eq(bcsUttoronCards.id, cardRow.id),
        eq(bcsUttoronCards.reps, cardRow.reps)
      )
    )
    .returning({ id: bcsUttoronCards.id });

  if (!updatedCard[0]) {
    return NextResponse.json(
      {
        error: "Card already reviewed; refreshing queue.",
        alreadyReviewed: true,
      },
      { status: 409 }
    );
  }

  await db.insert(bcsUttoronRevlogs).values({
    userId: owner.userId,
    cardId: cardRow.id,
    lectureCode: cardRow.lectureCode,
    presetTier: cardRow.presetTier,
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
    needsLeechRepairBefore: cardRow.needsLeechRepair,
    elapsedDays: outcome.revlog.elapsedDays,
    scheduledDays: outcome.revlog.scheduledDays,
    scheduledSecs: outcome.revlog.scheduledSecs,
    stabilityBefore: outcome.revlog.stabilityBefore,
    difficultyBefore: outcome.revlog.difficultyBefore,
    stabilityAfter: outcome.revlog.stabilityAfter,
    difficultyAfter: outcome.revlog.difficultyAfter,
    reviewDurationMs: durationMs ?? null,
  });

  const existingDaily = await db
    .select()
    .from(bcsUttoronDailyLogs)
    .where(
      and(
        eq(bcsUttoronDailyLogs.userId, owner.userId),
        eq(bcsUttoronDailyLogs.logDate, todayLogical)
      )
    )
    .limit(1);

  const wasNew = cardRow.state === CardState.New;
  const addedSecs = Math.round((durationMs ?? 9000) / 1000);

  if (existingDaily[0]) {
    await db
      .update(bcsUttoronDailyLogs)
      .set({
        reviewsCompleted: existingDaily[0].reviewsCompleted + 1,
        newCardsLearned: existingDaily[0].newCardsLearned + (wasNew ? 1 : 0),
        srsDurationSecs: existingDaily[0].srsDurationSecs + addedSecs,
        updatedAt: now,
      })
      .where(eq(bcsUttoronDailyLogs.id, existingDaily[0].id));
  } else {
    await db.insert(bcsUttoronDailyLogs).values({
      userId: owner.userId,
      logDate: todayLogical,
      reviewsCompleted: 1,
      newCardsLearned: wasNew ? 1 : 0,
      srsDurationSecs: addedSecs,
      updatedAt: now,
    });
  }

  const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
  if (workspace.queue.length === 0 && !workspace.dailyLog.stepFsrsDone) {
    await db
      .update(bcsUttoronDailyLogs)
      .set({ stepFsrsDone: true, updatedAt: now })
      .where(
        and(
          eq(bcsUttoronDailyLogs.userId, owner.userId),
          eq(bcsUttoronDailyLogs.logDate, todayLogical)
        )
      );
    workspace.dailyLog.stepFsrsDone = true;
  }

  return NextResponse.json({
    outcome: {
      cardId: cardRow.id,
      scheduledDays: outcome.scheduledDays,
      scheduledSecs: outcome.scheduledSecs,
      needsLeechRepair,
    },
    workspace,
  });
}
