import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsConstitutionCards,
  bcsConstitutionDailyLogs,
  bcsConstitutionRevlogs,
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
import { createDeterministicLoadBalancer } from "@/lib/bcs/vocab-server";
import {
  constCardRowToFsrsCard,
  toConstitutionScheduler,
} from "@/lib/bcs/constitution-fsrs";
import {
  ensureUserConstitutionPreset,
  getConstitutionCardDueHistogram,
  loadBcsConstitutionWorkspaceData,
} from "@/lib/bcs/constitution-server";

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
      .from(bcsConstitutionCards)
      .where(
        and(
          eq(bcsConstitutionCards.id, cardId),
          eq(bcsConstitutionCards.userId, owner.userId)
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
    ensureUserConstitutionPreset(owner.userId),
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

  const dueHistogram = await getConstitutionCardDueHistogram(
    owner.userId,
    todayStudyDay
  );
  const scheduler = toConstitutionScheduler(
    preset,
    tz,
    cutoff,
    createDeterministicLoadBalancer(dueHistogram, todayStudyDay)
  );

  const beforeCard = constCardRowToFsrsCard(cardRow);
  const outcome = scheduler.review(
    beforeCard,
    rating as RatingValue,
    now,
    durationMs
  );
  const nextCard = outcome.card;

  const leechThreshold = preset.leechThreshold ?? 3;
  const needsLeechRepair = computeNeedsLeechRepair({
    currentNeedsRepair: cardRow.needsLeechRepair,
    prevLapses: cardRow.lapses,
    nextLapses: nextCard.lapses,
    leechThreshold,
  });

  const updatedCard = await db
    .update(bcsConstitutionCards)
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
        eq(bcsConstitutionCards.id, cardRow.id),
        eq(bcsConstitutionCards.reps, cardRow.reps)
      )
    )
    .returning({ id: bcsConstitutionCards.id });

  if (!updatedCard[0]) {
    return NextResponse.json(
      {
        error: "Card already reviewed; refreshing queue.",
        alreadyReviewed: true,
      },
      { status: 409 }
    );
  }

  await Promise.all([
    // Article-level sibling burying until tomorrow
    db
      .update(bcsConstitutionCards)
      .set({
        buriedUntilStudyDay: todayStudyDay + 1,
        updatedAt: now,
      })
      .where(
        and(
          eq(bcsConstitutionCards.userId, owner.userId),
          eq(bcsConstitutionCards.articleKey, cardRow.articleKey),
          ne(bcsConstitutionCards.id, cardRow.id),
          eq(bcsConstitutionCards.suspended, false)
        )
      ),
    db.insert(bcsConstitutionRevlogs).values({
      userId: owner.userId,
      cardId: cardRow.id,
      articleKey: cardRow.articleKey,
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
    }),
  ]);

  // Increment daily counters
  const existingDaily = await db
    .select()
    .from(bcsConstitutionDailyLogs)
    .where(
      and(
        eq(bcsConstitutionDailyLogs.userId, owner.userId),
        eq(bcsConstitutionDailyLogs.logDate, todayLogical)
      )
    )
    .limit(1);

  const wasNew = cardRow.state === CardState.New;
  const addedSecs = Math.round((durationMs ?? 12000) / 1000);

  if (existingDaily[0]) {
    await db
      .update(bcsConstitutionDailyLogs)
      .set({
        reviewsCompleted: existingDaily[0].reviewsCompleted + 1,
        newCardsLearned: existingDaily[0].newCardsLearned + (wasNew ? 1 : 0),
        srsDurationSecs: existingDaily[0].srsDurationSecs + addedSecs,
        updatedAt: now,
      })
      .where(eq(bcsConstitutionDailyLogs.id, existingDaily[0].id));
  } else {
    await db.insert(bcsConstitutionDailyLogs).values({
      userId: owner.userId,
      logDate: todayLogical,
      reviewsCompleted: 1,
      newCardsLearned: wasNew ? 1 : 0,
      srsDurationSecs: addedSecs,
      updatedAt: now,
    });
  }

  const workspace = await loadBcsConstitutionWorkspaceData(
    owner.userId,
    tz,
    cutoff
  );

  // Auto-mark Block 1 done once due queue hits 0
  if (workspace.queue.length === 0 && !workspace.dailyLog.block1Done) {
    await db
      .update(bcsConstitutionDailyLogs)
      .set({ block1Done: true, updatedAt: now })
      .where(
        and(
          eq(bcsConstitutionDailyLogs.userId, owner.userId),
          eq(bcsConstitutionDailyLogs.logDate, todayLogical)
        )
      );
    workspace.dailyLog.block1Done = true;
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
