import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  constitutionCards,
  constitutionReviewLogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import {
  hydrateFsrsState,
  scheduleFsrsReview,
  type FsrsRating,
} from "@/lib/exams/fsrs";
import { syncDailyStudyScore } from "@/lib/syllabus/server";
import { normalizeConstitutionSettings } from "@/lib/constitution/types";

const VALID_RATINGS = new Set<FsrsRating>(["again", "hard", "good", "easy"]);

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      cardId?: string;
      rating?: FsrsRating;
      reviewKind?: "fsrs" | "trap_drill";
    };

    const cardId = body.cardId?.trim();
    const rating = body.rating;
    const reviewKind =
      body.reviewKind === "trap_drill" ? "trap_drill" : "fsrs";

    if (!cardId || !rating || !VALID_RATINGS.has(rating)) {
      return NextResponse.json(
        { error: "Invalid cardId or FSRS rating." },
        { status: 400 }
      );
    }

    const [[card], [settingsRow]] = await Promise.all([
      db
        .select()
        .from(constitutionCards)
        .where(
          and(
            eq(constitutionCards.id, cardId),
            eq(constitutionCards.userId, owner.userId)
          )
        )
        .limit(1),
      db
        .select({
          timezone: userSettings.timezone,
          dayCutoffHour: userSettings.dayCutoffHour,
          constitutionSettings: userSettings.constitutionSettings,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, owner.userId))
        .limit(1),
    ]);

    if (!card) {
      return NextResponse.json(
        { error: "Constitution card not found." },
        { status: 404 }
      );
    }

    const todayLogical = getLogicalDateString(
      settingsRow?.timezone ?? "Asia/Dhaka",
      settingsRow?.dayCutoffHour ?? 4
    );
    const settings = normalizeConstitutionSettings(
      settingsRow?.constitutionSettings
    );
    const now = new Date();
    const wasNewCard = card.fsrsState === 0;

    const scheduled = scheduleFsrsReview(
      hydrateFsrsState(card),
      rating,
      settings.desiredRetention,
      now
    );

    const [updated] = await db
      .update(constitutionCards)
      .set({
        fsrsState: scheduled.state,
        fsrsStability: scheduled.stability,
        fsrsDifficulty: scheduled.difficulty,
        fsrsReps: scheduled.reps,
        fsrsLapses: scheduled.lapses,
        srIntervalDays: scheduled.intervalDays,
        fsrsLastReview: now,
        nextReviewAt: scheduled.nextReviewAt
          ? new Date(scheduled.nextReviewAt)
          : null,
        firstLearnedDate: card.firstLearnedDate ?? todayLogical,
        updatedAt: now,
      })
      .where(eq(constitutionCards.id, card.id))
      .returning();

    await db.insert(constitutionReviewLogs).values({
      userId: owner.userId,
      cardId: card.id,
      logDate: todayLogical,
      rating,
      reviewKind,
      wasNewCard,
    });

    await syncDailyStudyScore(owner.userId, todayLogical, todayLogical);

    return NextResponse.json({
      ok: true,
      scheduled,
      card: {
        id: updated.id,
        fsrsState: updated.fsrsState,
        fsrsStability: updated.fsrsStability,
        fsrsDifficulty: updated.fsrsDifficulty,
        fsrsReps: updated.fsrsReps,
        fsrsLapses: updated.fsrsLapses,
        srIntervalDays: updated.srIntervalDays,
        nextReviewAt: updated.nextReviewAt?.toISOString() ?? null,
      },
    });
  } catch (err) {
    console.error("Constitution review failed:", err);
    return NextResponse.json(
      { error: "Failed to record constitution review." },
      { status: 500 }
    );
  }
}
