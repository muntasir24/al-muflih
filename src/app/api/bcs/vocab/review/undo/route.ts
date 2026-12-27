import { NextResponse } from "next/server";
import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsVocabCards,
  bcsVocabDailyLogs,
  bcsVocabNotes,
  bcsVocabRevlogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { CardState, getStudyDayNumber } from "@/lib/bcs/fsrs6";

export async function POST() {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settingsRows = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const timezone = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const rolloverHour = settingsRows[0]?.dayCutoffHour ?? 4;
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

  const latestRows = await db
    .select()
    .from(bcsVocabRevlogs)
    .where(
      and(
        eq(bcsVocabRevlogs.userId, owner.userId),
        eq(bcsVocabRevlogs.logDate, todayLogical)
      )
    )
    .orderBy(desc(bcsVocabRevlogs.reviewedAt))
    .limit(1);

  const rev = latestRows[0];
  if (!rev) {
    return NextResponse.json(
      { error: "No reviews today to undo." },
      { status: 404 }
    );
  }

  const [dailyRows, noteRows, otherNoteRevlogsToday] = await Promise.all([
    db
      .select()
      .from(bcsVocabDailyLogs)
      .where(
        and(
          eq(bcsVocabDailyLogs.userId, owner.userId),
          eq(bcsVocabDailyLogs.logDate, todayLogical)
        )
      )
      .limit(1),
    db
      .select({ createdLogDate: bcsVocabNotes.createdLogDate })
      .from(bcsVocabNotes)
      .where(
        and(
          eq(bcsVocabNotes.id, rev.noteId),
          eq(bcsVocabNotes.userId, owner.userId)
        )
      )
      .limit(1),
    db
      .select({ id: bcsVocabRevlogs.id })
      .from(bcsVocabRevlogs)
      .where(
        and(
          eq(bcsVocabRevlogs.userId, owner.userId),
          eq(bcsVocabRevlogs.noteId, rev.noteId),
          eq(bcsVocabRevlogs.logDate, todayLogical),
          ne(bcsVocabRevlogs.id, rev.id)
        )
      )
      .limit(1),
  ]);

  const daily = dailyRows[0];
  const noteRow = noteRows[0];
  const wasNew = rev.stateBefore === CardState.New;
  const undoneSecs = rev.reviewDurationMs
    ? Math.round(rev.reviewDurationMs / 1000)
    : 8;
  const shouldUnburySibling =
    Boolean(noteRow && noteRow.createdLogDate !== todayLogical) &&
    otherNoteRevlogsToday.length === 0;

  await Promise.all([
    db
      .update(bcsVocabCards)
      .set({
        state: rev.stateBefore,
        step: rev.stepBefore,
        stability: rev.stabilityBefore,
        difficulty: rev.difficultyBefore,
        dueAt: rev.dueAtBefore,
        dueStudyDay: rev.dueStudyDayBefore,
        lastReviewAt: rev.lastReviewAtBefore,
        scheduledDays: rev.scheduledDaysBefore,
        reps: rev.repsBefore,
        lapses: rev.lapsesBefore,
        leeched: rev.leechedBefore,
        needsLeechSurgery: rev.needsLeechSurgeryBefore,
        updatedAt: now,
      })
      .where(
        and(
          eq(bcsVocabCards.id, rev.cardId),
          eq(bcsVocabCards.userId, owner.userId)
        )
      ),
    shouldUnburySibling
      ? db
          .update(bcsVocabCards)
          .set({ buriedUntilStudyDay: null, updatedAt: now })
          .where(
            and(
              eq(bcsVocabCards.userId, owner.userId),
              eq(bcsVocabCards.noteId, rev.noteId),
              ne(bcsVocabCards.id, rev.cardId),
              eq(bcsVocabCards.buriedUntilStudyDay, todayStudyDay + 1)
            )
          )
      : Promise.resolve(),
    db.delete(bcsVocabRevlogs).where(eq(bcsVocabRevlogs.id, rev.id)),
    daily
      ? db
          .update(bcsVocabDailyLogs)
          .set({
            reviewsCompleted: Math.max(0, daily.reviewsCompleted - 1),
            newCardsLearned: Math.max(
              0,
              daily.newCardsLearned - (wasNew ? 1 : 0)
            ),
            srsDurationSecs: Math.max(0, daily.srsDurationSecs - undoneSecs),
            updatedAt: now,
          })
          .where(eq(bcsVocabDailyLogs.id, daily.id))
      : Promise.resolve(),
  ]);

  return NextResponse.json({ undone: true, cardId: rev.cardId });
}
