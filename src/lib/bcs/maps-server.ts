import { and, asc, desc, eq, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsMapAttempts,
  bcsMapCards,
  bcsMapDailyLogs,
  bcsMapUserProgress,
} from "@/db/schema";
import { getLogicalDateString } from "@/lib/utils";
import { ensureUserVocabPreset } from "./vocab-server";
import {
  BASE_MAPS_7,
  CADRE_6_MAP_AUDIT,
  MODULAR_OVERLAYS_6,
  computeMapCampaignState,
  computeScheduledDailyTarget,
} from "./maps-catalog";
import { normalizeBaseMapCode, normalizeOverlayCode } from "./maps-parser";
import { seededMapUsersDay } from "./warm-cache";
import type {
  MapAttemptDTO,
  MapAttemptKind,
  MapCampaignInfo,
  MapCardDTO,
  MapDailyLogDTO,
  MapLabelLanguage,
  MapScaffoldKind,
  MapSessionMode,
  MapStatsDTO,
  MapTemplateCode,
  MapUserProgressDTO,
  MapWorkspacePayload,
  ScheduledDailyMapTarget,
} from "./maps-types";

const STALE_REMOVED_CODES = ["M8", "M9", "M10"] as const;

function normalizeSessionMode(raw: string): MapSessionMode {
  if (raw === "emergency_5m") return "emergency_5m";
  if (raw === "exam_sim_15m") return "exam_sim_15m";
  return "daily_15m";
}

function normalizeTemplateCode(raw: string): MapTemplateCode {
  if (raw.startsWith("O")) {
    return normalizeOverlayCode(raw) ?? "O1";
  }
  return normalizeBaseMapCode(raw);
}

function normalizeLabelLanguage(raw: string): MapLabelLanguage {
  return raw === "en" ? "en" : "bn";
}

function cardRowToDto(row: typeof bcsMapCards.$inferSelect): MapCardDTO {
  return {
    id: row.id,
    templateCode: normalizeTemplateCode(row.templateCode),
    templateKind: row.templateKind === "overlay" ? "overlay" : "base",
    unlocked: row.unlocked,
    unlockedLogDate: row.unlockedLogDate ?? null,
    acquisitionDaysDone: row.acquisitionDaysDone,
    leitnerSlot: Math.min(5, Math.max(1, row.leitnerSlot || 1)),
    nextDueLogDate: row.nextDueLogDate,
    totalDraws: row.totalDraws,
    passedDraws: row.passedDraws,
    bestTimeSecs: row.bestTimeSecs ?? null,
    lastTimeSecs: row.lastTimeSecs ?? null,
    lastPracticedDate: row.lastPracticedDate ?? null,
    overlayReady: row.overlayReady,
    lastDriftNote: row.lastDriftNote ?? null,
  };
}

function dailyRowToDto(
  row: typeof bcsMapDailyLogs.$inferSelect
): MapDailyLogDTO {
  const phaseNum = Math.min(5, Math.max(1, row.activePhaseNumber || 1)) as
    | 1
    | 2
    | 3
    | 4
    | 5;
  return {
    logDate: row.logDate,
    sessionMode: normalizeSessionMode(row.sessionMode),
    activePhaseNumber: phaseNum,
    targetMapCode: normalizeBaseMapCode(row.targetMapCode),
    targetOverlayCode: normalizeOverlayCode(row.targetOverlayCode),
    coldDueMapsAttempted: row.coldDueMapsAttempted,
    coldDueMapsPassed: row.coldDueMapsPassed,
    block1Done: row.block1Done,
    targetDrawsCount: row.targetDrawsCount,
    krChecksCount: row.krChecksCount,
    bendDrillRepeated5x: row.bendDrillRepeated5x,
    noTracingHonored: row.noTracingHonored,
    block2Done: row.block2Done,
    gauntletMapCodes: Array.isArray(row.gauntletMapCodes)
      ? row.gauntletMapCodes.map(normalizeTemplateCode)
      : [],
    gauntletTimesSecs: Array.isArray(row.gauntletTimesSecs)
      ? row.gauntletTimesSecs.map((n) => Math.max(0, Math.round(Number(n) || 0)))
      : [],
    block3Done: row.block3Done,
    oneLineErrorLog: row.oneLineErrorLog ?? null,
    tomorrowFixNote: row.tomorrowFixNote ?? null,
    neonAuditDone: row.neonAuditDone,
    block4Done: row.block4Done,
    emergencyColdDueDone: row.emergencyColdDueDone,
    emergencyQuickM1Done: row.emergencyQuickM1Done,
  };
}

function emptyDailyLog(
  logDate: string,
  campaign: MapCampaignInfo,
  scheduledTarget: ScheduledDailyMapTarget
): MapDailyLogDTO {
  return {
    logDate,
    sessionMode:
      campaign.phase.phaseNumber === 5 ? "exam_sim_15m" : "daily_15m",
    activePhaseNumber: campaign.phase.phaseNumber,
    targetMapCode: scheduledTarget.mapCode,
    targetOverlayCode: scheduledTarget.overlayCode,
    coldDueMapsAttempted: 0,
    coldDueMapsPassed: 0,
    block1Done: false,
    targetDrawsCount: 0,
    krChecksCount: 0,
    bendDrillRepeated5x: false,
    noTracingHonored: true,
    block2Done: false,
    gauntletMapCodes: [],
    gauntletTimesSecs: [],
    block3Done: false,
    oneLineErrorLog: null,
    tomorrowFixNote: null,
    neonAuditDone: false,
    block4Done: false,
    emergencyColdDueDone: false,
    emergencyQuickM1Done: false,
  };
}

function attemptRowToDto(
  row: typeof bcsMapAttempts.$inferSelect
): MapAttemptDTO {
  return {
    id: row.id,
    logDate: row.logDate,
    templateCode: normalizeTemplateCode(row.templateCode),
    overlayCode: normalizeOverlayCode(row.overlayCode),
    attemptKind: (row.attemptKind as MapAttemptKind) || "target_drill",
    phaseNumber: row.phaseNumber,
    durationSecs: row.durationSecs,
    targetCeilingSecs: row.targetCeilingSecs,
    passedSpeed: row.passedSpeed,
    passedAccuracy: row.passedAccuracy,
    krChecked: row.krChecked,
    scaffoldUsed: (row.scaffoldUsed as MapScaffoldKind) || "blank_paper",
    proportionScore4: row.proportionScore4 ?? null,
    factualScore4: row.factualScore4 ?? null,
    presentationScore4: row.presentationScore4 ?? null,
    totalScore12: row.totalScore12 ?? null,
    tverskyWarnings: Array.isArray(row.tverskyWarnings)
      ? row.tverskyWarnings
      : [],
    factualFixes: Array.isArray(row.factualFixes) ? row.factualFixes : [],
    oneLineErrorLog: row.oneLineErrorLog ?? null,
    tomorrowBendDrill: row.tomorrowBendDrill ?? null,
    promptTitle: row.promptTitle ?? null,
    source: row.source === "neon_paste" ? "neon_paste" : "manual",
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Idempotently creates user progress and the 13 template cards (M1-M7 from map/, O1-O6),
 * and automatically removes any stale M8/M9/M10 rows.
 */
export async function ensureUserMapRecords(
  userId: string,
  todayLogical: string,
  campaign: MapCampaignInfo
): Promise<{
  progressRow: typeof bcsMapUserProgress.$inferSelect;
  cardRows: Array<typeof bcsMapCards.$inferSelect>;
}> {
  if (seededMapUsersDay.get(userId) === todayLogical) {
    const [progressRows, cardRows] = await Promise.all([
      db
        .select()
        .from(bcsMapUserProgress)
        .where(eq(bcsMapUserProgress.userId, userId))
        .limit(1),
      db
        .select()
        .from(bcsMapCards)
        .where(eq(bcsMapCards.userId, userId))
        .orderBy(asc(bcsMapCards.templateKind), asc(bcsMapCards.templateCode)),
    ]);

    if (progressRows[0] && cardRows.length > 0) {
      return {
        progressRow: progressRows[0],
        cardRows,
      };
    }
    seededMapUsersDay.delete(userId);
  }

  await db
    .insert(bcsMapUserProgress)
    .values({ userId })
    .onConflictDoNothing({ target: bcsMapUserProgress.userId });

  await db
    .delete(bcsMapCards)
    .where(
      and(
        eq(bcsMapCards.userId, userId),
        inArray(bcsMapCards.templateCode, [...STALE_REMOVED_CODES])
      )
    );

  const seedValues: Array<typeof bcsMapCards.$inferInsert> = [
    ...BASE_MAPS_7.map((m) => {
      const shouldUnlock =
        m.code === "M1" ||
        (!campaign.isPreCampaign && campaign.campaignDay >= m.introDay);
      return {
        userId,
        templateCode: m.code,
        templateKind: "base",
        unlocked: shouldUnlock,
        unlockedLogDate: shouldUnlock ? todayLogical : null,
        leitnerSlot: 1,
        nextDueLogDate: todayLogical,
      };
    }),
    ...MODULAR_OVERLAYS_6.map((o) => {
      const shouldUnlock =
        !campaign.isPreCampaign && campaign.campaignDay >= o.introDay;
      return {
        userId,
        templateCode: o.code,
        templateKind: "overlay",
        unlocked: shouldUnlock,
        unlockedLogDate: shouldUnlock ? todayLogical : null,
        leitnerSlot: 1,
        nextDueLogDate: todayLogical,
      };
    }),
  ];

  await db
    .insert(bcsMapCards)
    .values(seedValues)
    .onConflictDoNothing({
      target: [bcsMapCards.userId, bcsMapCards.templateCode],
    });

  const [progressRows, cardRows] = await Promise.all([
    db
      .select()
      .from(bcsMapUserProgress)
      .where(eq(bcsMapUserProgress.userId, userId))
      .limit(1),
    db
      .select()
      .from(bcsMapCards)
      .where(eq(bcsMapCards.userId, userId))
      .orderBy(asc(bcsMapCards.templateKind), asc(bcsMapCards.templateCode)),
  ]);

  if (!campaign.isPreCampaign) {
    const dueToUnlockCodes: string[] = [];
    for (const row of cardRows) {
      if (row.unlocked) continue;
      const spec =
        BASE_MAPS_7.find((m) => m.code === row.templateCode) ??
        MODULAR_OVERLAYS_6.find((o) => o.code === row.templateCode);
      if (
        spec &&
        campaign.campaignDay >= spec.introDay &&
        row.totalDraws === 0
      ) {
        dueToUnlockCodes.push(row.templateCode);
      }
    }
    if (dueToUnlockCodes.length > 0) {
      for (const code of dueToUnlockCodes) {
        await db
          .update(bcsMapCards)
          .set({
            unlocked: true,
            unlockedLogDate: todayLogical,
            nextDueLogDate: todayLogical,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(bcsMapCards.userId, userId),
              eq(bcsMapCards.templateCode, code),
              eq(bcsMapCards.unlocked, false)
            )
          );
      }
      const refreshedCards = await db
        .select()
        .from(bcsMapCards)
        .where(eq(bcsMapCards.userId, userId))
        .orderBy(asc(bcsMapCards.templateKind), asc(bcsMapCards.templateCode));
      seededMapUsersDay.set(userId, todayLogical);
      return {
        progressRow: progressRows[0],
        cardRows: refreshedCards,
      };
    }
  }

  seededMapUsersDay.set(userId, todayLogical);
  return {
    progressRow: progressRows[0],
    cardRows,
  };
}

export async function loadBcsMapWorkspaceData(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): Promise<MapWorkspacePayload> {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const preset = await ensureUserVocabPreset(userId);
  const campaign = computeMapCampaignState(
    preset.campaignStartDate,
    todayLogical
  );

  const [{ progressRow, cardRows }, allDailyRows, attemptRows] =
    await Promise.all([
      ensureUserMapRecords(userId, todayLogical, campaign),
      db
        .select()
        .from(bcsMapDailyLogs)
        .where(eq(bcsMapDailyLogs.userId, userId))
        .orderBy(desc(bcsMapDailyLogs.logDate)),
      db
        .select()
        .from(bcsMapAttempts)
        .where(eq(bcsMapAttempts.userId, userId))
        .orderBy(desc(bcsMapAttempts.createdAt))
        .limit(80),
    ]);

  const userProgress: MapUserProgressDTO = progressRow
    ? {
        setupTransparentOverlaysDone: progressRow.setupTransparentOverlaysDone,
        setupBlankSheetsPenDone: progressRow.setupBlankSheetsPenDone,
        setupLeitnerEnvelopeDone: progressRow.setupLeitnerEnvelopeDone,
        cadreAuditFixesReviewed: progressRow.cadreAuditFixesReviewed ?? {},
        phaseGraduationsPassed: progressRow.phaseGraduationsPassed ?? {},
        preferredLabelLanguage: normalizeLabelLanguage(
          progressRow.preferredLabelLanguage
        ),
      }
    : {
        setupTransparentOverlaysDone: false,
        setupBlankSheetsPenDone: false,
        setupLeitnerEnvelopeDone: false,
        cadreAuditFixesReviewed: {},
        phaseGraduationsPassed: {},
        preferredLabelLanguage: "bn",
      };

  const cards = cardRows.map(cardRowToDto);
  const baseOrder = new Map(BASE_MAPS_7.map((m, idx) => [m.code, idx]));
  const overlayOrder = new Map(
    MODULAR_OVERLAYS_6.map((o, idx) => [o.code, idx])
  );

  const baseCards = cards
    .filter((c) => c.templateKind === "base")
    .sort(
      (a, b) =>
        (baseOrder.get(
          a.templateCode as (typeof BASE_MAPS_7)[number]["code"]
        ) ?? 99) -
        (baseOrder.get(
          b.templateCode as (typeof BASE_MAPS_7)[number]["code"]
        ) ?? 99)
    );

  const overlayCards = cards
    .filter((c) => c.templateKind === "overlay")
    .sort(
      (a, b) =>
        (overlayOrder.get(
          a.templateCode as (typeof MODULAR_OVERLAYS_6)[number]["code"]
        ) ?? 99) -
        (overlayOrder.get(
          b.templateCode as (typeof MODULAR_OVERLAYS_6)[number]["code"]
        ) ?? 99)
    );

  const scheduledTarget = computeScheduledDailyTarget({
    campaign,
    baseCards,
    overlayCards,
    todayLogical,
  });

  const todayRow = allDailyRows.find((r) => r.logDate === todayLogical);
  const dailyLog = todayRow
    ? dailyRowToDto(todayRow)
    : emptyDailyLog(todayLogical, campaign, scheduledTarget);

  const dueCards = [...baseCards, ...overlayCards].filter(
    (c) => c.unlocked && c.nextDueLogDate <= todayLogical
  );

  const recentAttempts = attemptRows.slice(0, 40).map(attemptRowToDto);

  const totalDrawsFromCards = cards.reduce((sum, c) => sum + c.totalDraws, 0);
  const totalDrawsFromDaily = allDailyRows.reduce(
    (sum, r) =>
      sum +
      r.coldDueMapsAttempted +
      r.targetDrawsCount +
      r.gauntletMapCodes.length,
    0
  );
  const totalDraws = Math.max(totalDrawsFromCards, totalDrawsFromDaily);

  const activeDaysCount = allDailyRows.filter(
    (r) =>
      r.block1Done ||
      r.block2Done ||
      r.block3Done ||
      r.block4Done ||
      r.emergencyColdDueDone ||
      r.emergencyQuickM1Done
  ).length;

  const estimatedHours =
    Math.round(
      (allDailyRows.reduce((sum, r) => {
        if (r.sessionMode === "emergency_5m") {
          return (
            sum +
            (r.emergencyColdDueDone ? 3 : 0) +
            (r.emergencyQuickM1Done ? 2 : 0)
          );
        }
        return (
          sum +
          (r.block1Done ? 2 : 0) +
          (r.block2Done ? 8 : 0) +
          (r.block3Done ? 3 : 0) +
          (r.block4Done ? 2 : 0)
        );
      }, 0) /
        60) *
        10
    ) / 10;

  const sub30MapsCount = baseCards.filter(
    (c) => c.bestTimeSecs !== null && c.bestTimeSecs <= 30
  ).length;

  const recentDurations = recentAttempts
    .map((a) => a.durationSecs)
    .filter((d) => d > 0);
  const avgDurationSecs =
    recentDurations.length > 0
      ? Math.round(
          recentDurations.reduce((a, b) => a + b, 0) / recentDurations.length
        )
      : null;

  const cadreAuditReviewedCount = CADRE_6_MAP_AUDIT.filter((a) =>
    Boolean(userProgress.cadreAuditFixesReviewed[a.id])
  ).length;

  const stats: MapStatsDTO = {
    totalDraws,
    targetTotalDraws: 2460,
    estimatedHours,
    targetTotalHours: 75,
    unlockedBaseCount: baseCards.filter((c) => c.unlocked).length,
    unlockedOverlayCount: overlayCards.filter((c) => c.unlocked).length,
    dueCardsCount: dueCards.length,
    slot5MasteredCount: baseCards.filter((c) => c.leitnerSlot === 5).length,
    sub30MapsCount,
    avgDurationSecs,
    physicalOverlaysReadyCount: baseCards.filter((c) => c.overlayReady).length,
    cadreAuditReviewedCount,
    activeDaysCount,
  };

  return {
    todayLogical,
    campaignStartDate: preset.campaignStartDate,
    campaign,
    scheduledTarget,
    userProgress,
    dailyLog,
    baseCards,
    overlayCards,
    dueCards,
    recentAttempts,
    stats,
  };
}

export async function loadBcsMapHubSummary(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
) {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const preset = await ensureUserVocabPreset(userId);
  const campaign = computeMapCampaignState(
    preset.campaignStartDate,
    todayLogical
  );

  await ensureUserMapRecords(userId, todayLogical, campaign);

  const [todayRows, dueRows, allCardRows] = await Promise.all([
    db
      .select()
      .from(bcsMapDailyLogs)
      .where(
        and(
          eq(bcsMapDailyLogs.userId, userId),
          eq(bcsMapDailyLogs.logDate, todayLogical)
        )
      )
      .limit(1),
    db
      .select({ id: bcsMapCards.id })
      .from(bcsMapCards)
      .where(
        and(
          eq(bcsMapCards.userId, userId),
          eq(bcsMapCards.unlocked, true),
          lte(bcsMapCards.nextDueLogDate, todayLogical)
        )
      ),
    db
      .select({
        templateKind: bcsMapCards.templateKind,
        totalDraws: bcsMapCards.totalDraws,
        bestTimeSecs: bcsMapCards.bestTimeSecs,
      })
      .from(bcsMapCards)
      .where(eq(bcsMapCards.userId, userId)),
  ]);

  const t = todayRows[0];
  const mode = t ? normalizeSessionMode(t.sessionMode) : "daily_15m";
  let blocksDone = 0;
  let blocksTotal = 4;

  if (mode === "emergency_5m") {
    blocksTotal = 2;
    blocksDone = t
      ? (t.emergencyColdDueDone ? 1 : 0) + (t.emergencyQuickM1Done ? 1 : 0)
      : 0;
  } else {
    blocksTotal = 4;
    blocksDone = t
      ? (t.block1Done ? 1 : 0) +
        (t.block2Done ? 1 : 0) +
        (t.block3Done ? 1 : 0) +
        (t.block4Done ? 1 : 0)
      : 0;
  }

  const totalDraws = allCardRows.reduce((s, r) => s + r.totalDraws, 0);
  const sub30MapsCount = allCardRows.filter(
    (r) =>
      r.templateKind === "base" &&
      r.bestTimeSecs !== null &&
      r.bestTimeSecs <= 30
  ).length;

  return {
    todayLogical,
    campaign,
    sessionMode: mode,
    blocksDone,
    blocksTotal,
    dueCardsCount: dueRows.length,
    totalDraws,
    sub30MapsCount,
  };
}
