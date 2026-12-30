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
  Rating,
  getStudyDayNumber,
} from "@/lib/bcs/fsrs6";
import {
  buildBanglaSearchKey,
  normalizeBanglaText,
} from "@/lib/bcs/uttoron-bangla";
import {
  buildUttoronSchedulers,
  createUttoronExamAwareLoadBalancer,
  uttoronCardRowToFsrsCard,
} from "@/lib/bcs/uttoron-fsrs";
import {
  buildUttoronLoadBalancerMaps,
  ensureUserUttoronPreset,
} from "@/lib/bcs/uttoron-server";

const patchCardSchema = z.object({
  frontPrompt: z.string().trim().min(2).max(600).optional(),
  backAnswer: z.string().trim().min(1).max(500).optional(),
  optionAContrast: z.string().trim().max(300).nullable().optional(),
  distinguishingHook: z.string().trim().max(300).nullable().optional(),
  suspended: z.boolean().optional(),
  clearLeechRepair: z.boolean().optional(),
  demoteLapseToToday: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchCardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existing = await db
    .select()
    .from(bcsUttoronCards)
    .where(
      and(
        eq(bcsUttoronCards.id, id),
        eq(bcsUttoronCards.userId, owner.userId)
      )
    )
    .limit(1);

  const cur = existing[0];
  if (!cur) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  const d = parsed.data;
  const now = new Date();
  const nextFront =
    d.frontPrompt !== undefined
      ? normalizeBanglaText(d.frontPrompt)
      : cur.frontPrompt;
  const nextBack =
    d.backAnswer !== undefined
      ? normalizeBanglaText(d.backAnswer)
      : cur.backAnswer;
  const nextContrast =
    d.optionAContrast !== undefined
      ? d.optionAContrast
        ? normalizeBanglaText(d.optionAContrast)
        : null
      : cur.optionAContrast;
  const nextHook =
    d.distinguishingHook !== undefined
      ? d.distinguishingHook
        ? normalizeBanglaText(d.distinguishingHook)
        : null
      : cur.distinguishingHook;

  const updateSet: Record<string, unknown> = {
    frontPrompt: nextFront,
    backAnswer: nextBack,
    optionAContrast: nextContrast,
    distinguishingHook: nextHook,
    searchKey: buildBanglaSearchKey(
      `${nextFront} ${nextBack} ${nextContrast ?? ""}`
    ),
    updatedAt: now,
  };

  if (d.suspended !== undefined) updateSet.suspended = d.suspended;
  if (d.clearLeechRepair) updateSet.needsLeechRepair = false;

  if (d.demoteLapseToToday) {
    updateSet.presetTier = "confusion_90";
    updateSet.buriedUntilStudyDay = null;

    if (cur.state === CardState.New) {
      updateSet.dueAt = now;
      updateSet.dueStudyDay = null;
    } else {
      const [settingsRows, preset] = await Promise.all([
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
      const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
      const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;
      const todayLogical = getLogicalDateString(tz, cutoff, now);
      const todayStudyDay = getStudyDayNumber(now, tz, cutoff);
      const { dueHistogram, dayWeightMap } = await buildUttoronLoadBalancerMaps(
        owner.userId,
        preset,
        tz,
        cutoff,
        todayStudyDay
      );
      const lb = createUttoronExamAwareLoadBalancer(
        dueHistogram,
        dayWeightMap,
        todayStudyDay,
        preset.easyDayWeights?.fri ?? 0.5,
        preset.easyDayWeights?.sat ?? 1.0
      );
      const { confusionScheduler } = buildUttoronSchedulers(
        preset,
        tz,
        cutoff,
        lb
      );
      const beforeCard = uttoronCardRowToFsrsCard(cur);
      const outcome = confusionScheduler.review(beforeCard, Rating.Again, now);
      const nextCard = outcome.card;
      const nextNeedsLeechRepair =
        cur.needsLeechRepair ||
        (nextCard.lapses >= preset.leechThresholdConfusion &&
          nextCard.lapses > cur.lapses);

      updateSet.state = nextCard.state;
      updateSet.step = nextCard.step;
      updateSet.stability = nextCard.stability;
      updateSet.difficulty = nextCard.difficulty;
      updateSet.dueAt = nextCard.dueAt;
      updateSet.dueStudyDay = nextCard.dueStudyDay;
      updateSet.lastReviewAt = nextCard.lastReviewAt;
      updateSet.scheduledDays = nextCard.scheduledDays;
      updateSet.reps = nextCard.reps;
      updateSet.lapses = nextCard.lapses;
      updateSet.leeched = nextCard.leeched;
      updateSet.needsLeechRepair = nextNeedsLeechRepair;

      const [updated] = await db
        .update(bcsUttoronCards)
        .set(updateSet)
        .where(
          and(eq(bcsUttoronCards.id, cur.id), eq(bcsUttoronCards.reps, cur.reps))
        )
        .returning();

      if (!updated) {
        return NextResponse.json(
          { error: "Card was concurrently updated; please refresh." },
          { status: 409 }
        );
      }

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

      await Promise.all([
        db.insert(bcsUttoronRevlogs).values({
          userId: owner.userId,
          cardId: cur.id,
          lectureCode: cur.lectureCode,
          presetTier: "confusion_90",
          reviewedAt: now,
          logDate: todayLogical,
          rating: Rating.Again,
          stateBefore: cur.state,
          stepBefore: cur.step,
          dueAtBefore: cur.dueAt,
          dueStudyDayBefore: cur.dueStudyDay,
          lastReviewAtBefore: cur.lastReviewAt,
          scheduledDaysBefore: cur.scheduledDays,
          repsBefore: cur.reps,
          lapsesBefore: cur.lapses,
          leechedBefore: cur.leeched,
          needsLeechRepairBefore: cur.needsLeechRepair,
          elapsedDays: outcome.revlog.elapsedDays,
          scheduledDays: outcome.revlog.scheduledDays,
          scheduledSecs: outcome.revlog.scheduledSecs,
          stabilityBefore: outcome.revlog.stabilityBefore,
          difficultyBefore: outcome.revlog.difficultyBefore,
          stabilityAfter: outcome.revlog.stabilityAfter,
          difficultyAfter: outcome.revlog.difficultyAfter,
          reviewDurationMs: null,
        }),
        existingDaily[0]
          ? db
              .update(bcsUttoronDailyLogs)
              .set({
                reviewsCompleted: existingDaily[0].reviewsCompleted + 1,
                updatedAt: now,
              })
              .where(eq(bcsUttoronDailyLogs.id, existingDaily[0].id))
          : db.insert(bcsUttoronDailyLogs).values({
              userId: owner.userId,
              logDate: todayLogical,
              reviewsCompleted: 1,
              updatedAt: now,
            }),
      ]);

      return NextResponse.json({ card: updated });
    }
  }

  const [updated] = await db
    .update(bcsUttoronCards)
    .set(updateSet)
    .where(eq(bcsUttoronCards.id, cur.id))
    .returning();

  return NextResponse.json({ card: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await db
    .delete(bcsUttoronCards)
    .where(
      and(
        eq(bcsUttoronCards.id, id),
        eq(bcsUttoronCards.userId, owner.userId)
      )
    );

  return NextResponse.json({ deletedId: id });
}
