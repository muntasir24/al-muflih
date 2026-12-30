import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsConstitutionCards,
  bcsConstitutionDailyLogs,
  bcsConstitutionPresets,
  bcsConstitutionRevlogs,
  bcsConstitutionUnitProgress,
  bcsConstitutionWrittenLogs,
  bcsMapAttempts,
  bcsMapCards,
  bcsMapDailyLogs,
  bcsMapUserProgress,
  bcsMathDailyLogs,
  bcsMathErrorItems,
  bcsMathMockLogs,
  bcsMathWeekProgress,
  bcsNewspaperDailyLogs,
  bcsNewspaperMonthlyAudits,
  bcsSpeakingDailyLogs,
  bcsSpeakingErrorItems,
  bcsSpeakingMonthlyBenchmarks,
  bcsSpeakingVivaScripts,
  bcsUttoronCards,
  bcsUttoronDailyLogs,
  bcsUttoronExamLogs,
  bcsUttoronLectureProgress,
  bcsUttoronPresets,
  bcsUttoronRevlogs,
  bcsUttoronRoutineEvents,
  bcsUttoronStagingCards,
  bcsVocabCards,
  bcsVocabDailyLogs,
  bcsVocabNotes,
  bcsVocabPresets,
  bcsVocabRevlogs,
  dailyActivityScores,
  dailyIbadahLogs,
  quranPlaylists,
  quranPlaylistVideos,
  userSettings,
} from "@/db/schema";
import { getApiOwner, invalidateOwnerSettingsCache } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { FSRS6_DEFAULT_PARAMETERS } from "@/lib/bcs/fsrs6";
import { ensureUserPart1RoutineSeeded } from "@/lib/bcs/uttoron-server";
import { invalidateAllBcsWarmCaches } from "@/lib/bcs/warm-cache";

const globalResetSchema = z.object({
  confirm: z.literal("RESET_ALL"),
});

function addDaysIsoUtc(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Global Day-0 Reset: deletes all Ibadah + 7 BCS progress/card/revlog/log tables
 * for the authenticated owner, resets FSRS presets to defaults starting Day 0,
 * and re-seeds the clean Part-01 Uttoron routine. Better Auth session & settings preserved.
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

  const parsed = globalResetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Confirmation token RESET_ALL is required." },
      { status: 400 }
    );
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
  const resetStartDate =
    todayLogical < "2027-01-01" ? "2027-01-01" : addDaysIsoUtc(todayLogical, 1);

  // 1. Delete all dependent/child rows first (FK-safe)
  await Promise.all([
    db.delete(dailyIbadahLogs).where(eq(dailyIbadahLogs.userId, owner.userId)),
    db
      .delete(dailyActivityScores)
      .where(eq(dailyActivityScores.userId, owner.userId)),
    db
      .delete(quranPlaylistVideos)
      .where(eq(quranPlaylistVideos.userId, owner.userId)),
    db.delete(bcsVocabRevlogs).where(eq(bcsVocabRevlogs.userId, owner.userId)),
    db
      .delete(bcsNewspaperDailyLogs)
      .where(eq(bcsNewspaperDailyLogs.userId, owner.userId)),
    db
      .delete(bcsNewspaperMonthlyAudits)
      .where(eq(bcsNewspaperMonthlyAudits.userId, owner.userId)),
    db
      .delete(bcsSpeakingDailyLogs)
      .where(eq(bcsSpeakingDailyLogs.userId, owner.userId)),
    db
      .delete(bcsSpeakingErrorItems)
      .where(eq(bcsSpeakingErrorItems.userId, owner.userId)),
    db
      .delete(bcsSpeakingVivaScripts)
      .where(eq(bcsSpeakingVivaScripts.userId, owner.userId)),
    db
      .delete(bcsSpeakingMonthlyBenchmarks)
      .where(eq(bcsSpeakingMonthlyBenchmarks.userId, owner.userId)),
    db
      .delete(bcsMathDailyLogs)
      .where(eq(bcsMathDailyLogs.userId, owner.userId)),
    db
      .delete(bcsMathErrorItems)
      .where(eq(bcsMathErrorItems.userId, owner.userId)),
    db
      .delete(bcsMathWeekProgress)
      .where(eq(bcsMathWeekProgress.userId, owner.userId)),
    db.delete(bcsMathMockLogs).where(eq(bcsMathMockLogs.userId, owner.userId)),
    db
      .delete(bcsConstitutionRevlogs)
      .where(eq(bcsConstitutionRevlogs.userId, owner.userId)),
    db
      .delete(bcsConstitutionUnitProgress)
      .where(eq(bcsConstitutionUnitProgress.userId, owner.userId)),
    db
      .delete(bcsConstitutionDailyLogs)
      .where(eq(bcsConstitutionDailyLogs.userId, owner.userId)),
    db
      .delete(bcsConstitutionWrittenLogs)
      .where(eq(bcsConstitutionWrittenLogs.userId, owner.userId)),
    db.delete(bcsMapDailyLogs).where(eq(bcsMapDailyLogs.userId, owner.userId)),
    db.delete(bcsMapAttempts).where(eq(bcsMapAttempts.userId, owner.userId)),
    db.delete(bcsMapCards).where(eq(bcsMapCards.userId, owner.userId)),
    db
      .delete(bcsMapUserProgress)
      .where(eq(bcsMapUserProgress.userId, owner.userId)),
    db
      .delete(bcsUttoronRevlogs)
      .where(eq(bcsUttoronRevlogs.userId, owner.userId)),
    db
      .delete(bcsUttoronStagingCards)
      .where(eq(bcsUttoronStagingCards.userId, owner.userId)),
    db
      .delete(bcsUttoronLectureProgress)
      .where(eq(bcsUttoronLectureProgress.userId, owner.userId)),
    db
      .delete(bcsUttoronExamLogs)
      .where(eq(bcsUttoronExamLogs.userId, owner.userId)),
    db
      .delete(bcsUttoronDailyLogs)
      .where(eq(bcsUttoronDailyLogs.userId, owner.userId)),
  ]);

  // 2. Delete mid-level cards, notes, playlists, and routine events
  await Promise.all([
    db.delete(quranPlaylists).where(eq(quranPlaylists.userId, owner.userId)),
    db.delete(bcsVocabCards).where(eq(bcsVocabCards.userId, owner.userId)),
    db.delete(bcsVocabDailyLogs).where(eq(bcsVocabDailyLogs.userId, owner.userId)),
    db
      .delete(bcsConstitutionCards)
      .where(eq(bcsConstitutionCards.userId, owner.userId)),
    db.delete(bcsUttoronCards).where(eq(bcsUttoronCards.userId, owner.userId)),
    db
      .delete(bcsUttoronRoutineEvents)
      .where(eq(bcsUttoronRoutineEvents.userId, owner.userId)),
  ]);

  await db.delete(bcsVocabNotes).where(eq(bcsVocabNotes.userId, owner.userId));

  // 3. Reset FSRS presets & settings cleanly to Day 0 defaults (preserving auth & location)
  await Promise.all([
    db
      .update(userSettings)
      .set({
        lastSadaqahDate: null,
        ramadanMode: false,
        bcsVivaProfile: null,
        updatedAt: now,
      })
      .where(eq(userSettings.userId, owner.userId)),
    db
      .update(bcsVocabPresets)
      .set({
        weights: [...FSRS6_DEFAULT_PARAMETERS],
        desiredRetention: 0.87,
        maximumInterval: 36500,
        learningStepsSecs: [60, 600],
        relearningStepsSecs: [600],
        enableFuzz: true,
        campaignStartDate: resetStartDate,
        backlogRecoveryMode: false,
        lastOptimizedAt: null,
        optimizedRevlogCount: 0,
        updatedAt: now,
      })
      .where(eq(bcsVocabPresets.userId, owner.userId)),
    db
      .update(bcsConstitutionPresets)
      .set({
        weights: [...FSRS6_DEFAULT_PARAMETERS],
        desiredRetention: 0.9,
        maximumInterval: 365,
        leechThreshold: 3,
        dailyNewCardsCap: 6,
        campaignStartDate: resetStartDate,
        backlogRecoveryMode: false,
        lastOptimizedAt: null,
        optimizedRevlogCount: 0,
        updatedAt: now,
      })
      .where(eq(bcsConstitutionPresets.userId, owner.userId)),
    db
      .update(bcsUttoronPresets)
      .set({
        weights: [...FSRS6_DEFAULT_PARAMETERS],
        desiredRetentionCore: 0.88,
        desiredRetentionConfusion: 0.9,
        maximumInterval: 180,
        leechThresholdCore: 6,
        leechThresholdConfusion: 4,
        dailyNewCardsCap: 30,
        campaignStartDate: resetStartDate,
        ramadanMode: false,
        backlogRecoveryMode: false,
        lastOptimizedAt: null,
        optimizedRevlogCount: 0,
        updatedAt: now,
      })
      .where(eq(bcsUttoronPresets.userId, owner.userId)),
  ]);

  // 4. Clear warm caches and re-seed clean Part-01 routine
  invalidateOwnerSettingsCache(owner.userId);
  invalidateAllBcsWarmCaches(owner.userId);
  await ensureUserPart1RoutineSeeded(owner.userId);

  return NextResponse.json({
    ok: true,
    resetStartDate,
  });
}
