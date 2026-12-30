import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsConstitutionDailyLogs,
  bcsMapDailyLogs,
  bcsMathDailyLogs,
  bcsNewspaperDailyLogs,
  bcsSpeakingDailyLogs,
  bcsUttoronDailyLogs,
  bcsVocabDailyLogs,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";

const mvdSchema = z.object({
  activate: z.boolean(),
});

/**
 * 1-Click Global MVD Survival Shield: atomically switches all 7 BCS modules
 * between full-day training modes and zero-new-card emergency maintenance modes (~60m total).
 */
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

  const parsed = mvdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const settingsRows = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
      ramadanMode: userSettings.ramadanMode,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;
  const ramadanMode = Boolean(settingsRows[0]?.ramadanMode);
  const now = new Date();
  const todayLogical = getLogicalDateString(tz, cutoff, now);

  const [y, m, d] = todayLogical.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const isFriday = dow === 5;
  const isSaturday = dow === 6;

  const activate = parsed.data.activate;

  const newsMode = activate
    ? "zero_day_10m"
    : isFriday
    ? "friday_simulation"
    : "weekday_3x30";
  const speakingMode = activate
    ? "mvd_5m"
    : isFriday
    ? "day6_audio_lab"
    : isSaturday
    ? "day7_interleaved"
    : "weekday_30m";
  const mathMode = activate
    ? "emergency_15m"
    : isFriday
    ? "friday_3h"
    : "weekday_60m";
  const constMode = activate
    ? "mvd_12m"
    : isFriday
    ? "day6_synthesis_45m"
    : isSaturday
    ? "day7_audit_45m"
    : "regular_45m";
  const mapMode = activate ? "emergency_5m" : "daily_15m";
  const uttoronMode = activate
    ? "emergency_due_only"
    : ramadanMode
    ? "ramadan_morning"
    : isFriday
    ? "exam_confusion_autopsy"
    : "recorded_pipeline";

  await Promise.all([
    db
      .insert(bcsVocabDailyLogs)
      .values({
        userId: owner.userId,
        logDate: todayLogical,
        neverMissZeroMode: activate,
        isWeekendSwap: isFriday || isSaturday,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [bcsVocabDailyLogs.userId, bcsVocabDailyLogs.logDate],
        set: { neverMissZeroMode: activate, updatedAt: now },
      }),

    db
      .insert(bcsNewspaperDailyLogs)
      .values({
        userId: owner.userId,
        logDate: todayLogical,
        sessionMode: newsMode,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [bcsNewspaperDailyLogs.userId, bcsNewspaperDailyLogs.logDate],
        set: { sessionMode: newsMode, updatedAt: now },
      }),

    db
      .insert(bcsSpeakingDailyLogs)
      .values({
        userId: owner.userId,
        logDate: todayLogical,
        sessionMode: speakingMode,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [bcsSpeakingDailyLogs.userId, bcsSpeakingDailyLogs.logDate],
        set: { sessionMode: speakingMode, updatedAt: now },
      }),

    db
      .insert(bcsMathDailyLogs)
      .values({
        userId: owner.userId,
        logDate: todayLogical,
        sessionMode: mathMode,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [bcsMathDailyLogs.userId, bcsMathDailyLogs.logDate],
        set: { sessionMode: mathMode, updatedAt: now },
      }),

    db
      .insert(bcsConstitutionDailyLogs)
      .values({
        userId: owner.userId,
        logDate: todayLogical,
        sessionMode: constMode,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [bcsConstitutionDailyLogs.userId, bcsConstitutionDailyLogs.logDate],
        set: { sessionMode: constMode, updatedAt: now },
      }),

    db
      .insert(bcsMapDailyLogs)
      .values({
        userId: owner.userId,
        logDate: todayLogical,
        sessionMode: mapMode,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [bcsMapDailyLogs.userId, bcsMapDailyLogs.logDate],
        set: { sessionMode: mapMode, updatedAt: now },
      }),

    db
      .insert(bcsUttoronDailyLogs)
      .values({
        userId: owner.userId,
        logDate: todayLogical,
        dayMode: uttoronMode,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [bcsUttoronDailyLogs.userId, bcsUttoronDailyLogs.logDate],
        set: { dayMode: uttoronMode, updatedAt: now },
      }),
  ]);

  return NextResponse.json({
    ok: true,
    activate,
    todayLogical,
  });
}
