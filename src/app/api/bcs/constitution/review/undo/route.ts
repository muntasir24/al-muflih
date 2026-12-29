import { NextResponse } from "next/server";
import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsConstitutionCards,
  bcsConstitutionDailyLogs,
  bcsConstitutionRevlogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { CardState } from "@/lib/bcs/fsrs6";
import { loadBcsConstitutionWorkspaceData } from "@/lib/bcs/constitution-server";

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
    .from(bcsConstitutionRevlogs)
    .where(
      and(
        eq(bcsConstitutionRevlogs.userId, owner.userId),
        eq(bcsConstitutionRevlogs.logDate, todayLogical)
      )
    )
    .orderBy(desc(bcsConstitutionRevlogs.reviewedAt))
    .limit(1);

  const latest = revlogRows[0];
  if (!latest) {
    return NextResponse.json(
      { error: "No Constitution reviews found today to undo." },
      { status: 404 }
    );
  }

  await Promise.all([
    db
      .update(bcsConstitutionCards)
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
      .where(eq(bcsConstitutionCards.id, latest.cardId)),
    db
      .update(bcsConstitutionCards)
      .set({ buriedUntilStudyDay: null, updatedAt: now })
      .where(
        and(
          eq(bcsConstitutionCards.userId, owner.userId),
          eq(bcsConstitutionCards.articleKey, latest.articleKey),
          ne(bcsConstitutionCards.id, latest.cardId)
        )
      ),
    db
      .delete(bcsConstitutionRevlogs)
      .where(eq(bcsConstitutionRevlogs.id, latest.id)),
  ]);

  const dailyRows = await db
    .select()
    .from(bcsConstitutionDailyLogs)
    .where(
      and(
        eq(bcsConstitutionDailyLogs.userId, owner.userId),
        eq(bcsConstitutionDailyLogs.logDate, todayLogical)
      )
    )
    .limit(1);

  if (dailyRows[0]) {
    const wasNew = latest.stateBefore === CardState.New;
    await db
      .update(bcsConstitutionDailyLogs)
      .set({
        reviewsCompleted: Math.max(0, dailyRows[0].reviewsCompleted - 1),
        newCardsLearned: Math.max(
          0,
          dailyRows[0].newCardsLearned - (wasNew ? 1 : 0)
        ),
        block1Done: false,
        updatedAt: now,
      })
      .where(eq(bcsConstitutionDailyLogs.id, dailyRows[0].id));
  }

  const workspace = await loadBcsConstitutionWorkspaceData(
    owner.userId,
    tz,
    cutoff
  );

  return NextResponse.json({ undoneRevlogId: latest.id, workspace });
}
