import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsUttoronCards,
  bcsUttoronDailyLogs,
  bcsUttoronRevlogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { CardState } from "@/lib/bcs/fsrs6";
import { loadBcsUttoronWorkspaceData } from "@/lib/bcs/uttoron-server";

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

  const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;
  const now = new Date();
  const todayLogical = getLogicalDateString(tz, cutoff, now);

  const revlogRows = await db
    .select()
    .from(bcsUttoronRevlogs)
    .where(
      and(
        eq(bcsUttoronRevlogs.userId, owner.userId),
        eq(bcsUttoronRevlogs.logDate, todayLogical)
      )
    )
    .orderBy(desc(bcsUttoronRevlogs.reviewedAt))
    .limit(1);

  const latest = revlogRows[0];
  if (!latest) {
    return NextResponse.json(
      { error: "No Uttoron reviews found today to undo." },
      { status: 404 }
    );
  }

  await Promise.all([
    db
      .update(bcsUttoronCards)
      .set({
        state: latest.stateBefore,
        step: latest.stepBefore,
        stability: latest.stabilityBefore,
        difficulty: latest.difficultyBefore,
        dueAt: latest.dueAtBefore,
        dueStudyDay: latest.dueStudyDayBefore,
        lastReviewAt: latest.lastReviewAtBefore,
        scheduledDays: latest.scheduledDaysBefore,
        reps: latest.repsBefore,
        lapses: latest.lapsesBefore,
        leeched: latest.leechedBefore,
        needsLeechRepair: latest.needsLeechRepairBefore,
        updatedAt: now,
      })
      .where(eq(bcsUttoronCards.id, latest.cardId)),
    db
      .delete(bcsUttoronRevlogs)
      .where(eq(bcsUttoronRevlogs.id, latest.id)),
  ]);

  const dailyRows = await db
    .select()
    .from(bcsUttoronDailyLogs)
    .where(
      and(
        eq(bcsUttoronDailyLogs.userId, owner.userId),
        eq(bcsUttoronDailyLogs.logDate, todayLogical)
      )
    )
    .limit(1);

  if (dailyRows[0]) {
    const wasNew = latest.stateBefore === CardState.New;
    const undoneSecs = Math.round((latest.reviewDurationMs ?? 9000) / 1000);
    await db
      .update(bcsUttoronDailyLogs)
      .set({
        reviewsCompleted: Math.max(0, dailyRows[0].reviewsCompleted - 1),
        newCardsLearned: Math.max(
          0,
          dailyRows[0].newCardsLearned - (wasNew ? 1 : 0)
        ),
        srsDurationSecs: Math.max(0, dailyRows[0].srsDurationSecs - undoneSecs),
        stepFsrsDone: false,
        updatedAt: now,
      })
      .where(eq(bcsUttoronDailyLogs.id, dailyRows[0].id));
  }

  const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
  return NextResponse.json({ undoneRevlogId: latest.id, workspace });
}
