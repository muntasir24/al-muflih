import { and, asc, desc, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsNewspaperDailyLogs,
  bcsSpeakingDailyLogs,
  bcsSpeakingErrorItems,
  bcsSpeakingMonthlyBenchmarks,
  bcsSpeakingVivaScripts,
  bcsVocabNotes,
} from "@/db/schema";
import { getLogicalDateString } from "@/lib/utils";
import { ensureUserVocabPreset } from "./vocab-server";
import { loadRecentDecodedConstitutionVivaTopics } from "./constitution-server";
import {
  computeSpeakingCampaignPhase,
  DEFAULT_VIVA_PROFILE,
  mapNewsThemeTabToVivaDomain,
  OFFICER_RESCUE_FRAMES,
  SPACED_INTERVAL_DAYS,
  VIVA_SCRIPT_TEMPLATES,
  WEEKLY_SPEAKING_ROTATION,
  type CompetencyCategory,
  type NewspaperSpeakingCandidate,
  type ScriptKind,
  type SpeakingBenchmarkDTO,
  type SpeakingDailyLogDTO,
  type SpeakingErrorCategory,
  type SpeakingErrorItemDTO,
  type SpeakingSessionMode,
  type SpeakingStatsDTO,
  type SpeakingWorkspacePayload,
  type VivaDomainKey,
  type VivaPersonalProfile,
  type VivaScriptDTO,
} from "./speaking-types";

export function addDaysToIsoDate(isoDate: string, daysToAdd: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysToAdd));
  return dt.toISOString().slice(0, 10);
}

/**
 * Same-day guard for Speaking 1->3->7->21->60d error spiral so double-clicks
 * on "Spoke 3x" within the same logical day do not skip intermediate stages.
 */
export function resolveSpeakingErrorSpoke3x(params: {
  intervalStage: number;
  timesSpoken3x: number;
  lastPracticedDate: string | null;
  todayLogical: string;
}): {
  nextStage: number;
  nextTimesSpoken: number;
  isMastered: boolean;
  nextDueLogDate: string;
} {
  const alreadyPracticedToday = params.lastPracticedDate === params.todayLogical;
  const nextStage = alreadyPracticedToday
    ? params.intervalStage
    : Math.min(SPACED_INTERVAL_DAYS.length, params.intervalStage + 1);
  const nextTimesSpoken = alreadyPracticedToday
    ? params.timesSpoken3x
    : params.timesSpoken3x + 1;
  const isMastered = nextStage >= SPACED_INTERVAL_DAYS.length;
  const daysOut = isMastered
    ? 90
    : SPACED_INTERVAL_DAYS[
        Math.min(Math.max(0, nextStage), SPACED_INTERVAL_DAYS.length - 1)
      ] ?? 60;

  return {
    nextStage,
    nextTimesSpoken,
    isMastered,
    nextDueLogDate: addDaysToIsoDate(params.todayLogical, daysOut),
  };
}

function normalizeSessionMode(raw: string): SpeakingSessionMode {
  if (raw === "day6_audio_lab") return "day6_audio_lab";
  if (raw === "day7_interleaved") return "day7_interleaved";
  if (raw === "mvd_5m") return "mvd_5m";
  return "weekday_30m";
}

function normalizeVivaDomain(raw: string): VivaDomainKey {
  const valid: readonly VivaDomainKey[] = [
    "personal_cadre",
    "star_competency",
    "home_district",
    "constitution_liberation",
    "economy_global",
    "ethics_crisis",
    "impromptu_speech",
  ];
  return (valid as readonly string[]).includes(raw)
    ? (raw as VivaDomainKey)
    : "constitution_liberation";
}

function emptySpeakingDailyLog(
  logDate: string,
  defaultRung: number,
  defaultEngine: "gemini_live_mobile" | "ai_studio_live_webcam",
  weeklyItem: (typeof WEEKLY_SPEAKING_ROTATION)[number],
  rescueFrameId: string
): SpeakingDailyLogDTO {
  return {
    logDate,
    sessionMode: weeklyItem.suggestedMode,
    comfortRung: defaultRung,
    vivaDomain: weeklyItem.vivaDomain,
    topicTitle: weeklyItem.suggestedTopicEn,
    threeBulletCues: ["", "", ""],
    spacedErrorsReviewed: 0,
    rescueFrameId,
    warmupDone: false,
    shadowingSource: "bbc_news",
    shadowingPasses: 0,
    shadowingSecs: 0,
    shadowingDone: false,
    engineSurface: defaultEngine,
    monologue321Done: false,
    liveVivaQaDone: false,
    webcamPostureActive: defaultRung >= 4,
    banglaSwitchHandled: false,
    standingImpromptu60sDone: false,
    speakingDurationSecs: 0,
    speakingDone: false,
    neonAuditDone: false,
    spokenRepairs3xDone: false,
    vivaSubstanceNote: null,
    rawAudioUploadedDone: false,
    prosodyStressNotes: null,
    asrMismatchCheckDone: false,
  };
}

function dailyRowToDto(
  row: typeof bcsSpeakingDailyLogs.$inferSelect
): SpeakingDailyLogDTO {
  const cues = Array.isArray(row.threeBulletCues)
    ? [
        row.threeBulletCues[0] ?? "",
        row.threeBulletCues[1] ?? "",
        row.threeBulletCues[2] ?? "",
      ]
    : ["", "", ""];
  return {
    logDate: row.logDate,
    sessionMode: normalizeSessionMode(row.sessionMode),
    comfortRung: row.comfortRung,
    vivaDomain: normalizeVivaDomain(row.vivaDomain),
    topicTitle: row.topicTitle ?? null,
    threeBulletCues: cues,
    spacedErrorsReviewed: row.spacedErrorsReviewed,
    rescueFrameId: row.rescueFrameId ?? null,
    warmupDone: row.warmupDone,
    shadowingSource: row.shadowingSource,
    shadowingPasses: row.shadowingPasses,
    shadowingSecs: row.shadowingSecs,
    shadowingDone: row.shadowingDone,
    engineSurface: row.engineSurface,
    monologue321Done: row.monologue321Done,
    liveVivaQaDone: row.liveVivaQaDone,
    webcamPostureActive: row.webcamPostureActive,
    banglaSwitchHandled: row.banglaSwitchHandled,
    standingImpromptu60sDone: row.standingImpromptu60sDone,
    speakingDurationSecs: row.speakingDurationSecs,
    speakingDone: row.speakingDone,
    neonAuditDone: row.neonAuditDone,
    spokenRepairs3xDone: row.spokenRepairs3xDone,
    vivaSubstanceNote: row.vivaSubstanceNote ?? null,
    rawAudioUploadedDone: row.rawAudioUploadedDone,
    prosodyStressNotes: row.prosodyStressNotes ?? null,
    asrMismatchCheckDone: row.asrMismatchCheckDone,
  };
}

function errorRowToDto(
  row: typeof bcsSpeakingErrorItems.$inferSelect
): SpeakingErrorItemDTO {
  return {
    id: row.id,
    createdLogDate: row.createdLogDate,
    errorCategory: row.errorCategory as SpeakingErrorCategory,
    originalSlip: row.originalSlip,
    selfRepairHint: row.selfRepairHint ?? null,
    officerUpgrade: row.officerUpgrade,
    whyReason: row.whyReason ?? null,
    intervalStage: row.intervalStage,
    nextDueLogDate: row.nextDueLogDate,
    timesSpoken3x: row.timesSpoken3x,
    isMastered: row.isMastered,
    lastPracticedDate: row.lastPracticedDate ?? null,
  };
}

export function normalizeVivaProfile(raw: unknown): VivaPersonalProfile {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    honorsSubject:
      typeof obj.honorsSubject === "string"
        ? obj.honorsSubject
        : DEFAULT_VIVA_PROFILE.honorsSubject,
    degreeTitle:
      typeof obj.degreeTitle === "string"
        ? obj.degreeTitle
        : DEFAULT_VIVA_PROFILE.degreeTitle,
    homeDistrict:
      typeof obj.homeDistrict === "string"
        ? obj.homeDistrict
        : DEFAULT_VIVA_PROFILE.homeDistrict,
    firstCadre:
      typeof obj.firstCadre === "string"
        ? obj.firstCadre
        : DEFAULT_VIVA_PROFILE.firstCadre,
    secondCadre:
      typeof obj.secondCadre === "string"
        ? obj.secondCadre
        : DEFAULT_VIVA_PROFILE.secondCadre,
  };
}

export async function loadBcsSpeakingWorkspaceData(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4,
  rawVivaProfile?: unknown
): Promise<SpeakingWorkspacePayload> {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const [y, m, d] = todayLogical.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const weeklySuggestion =
    WEEKLY_SPEAKING_ROTATION.find((w) => w.dow === dow) ??
    WEEKLY_SPEAKING_ROTATION[0];
  const rescueFrameOfDay =
    OFFICER_RESCUE_FRAMES[dow % OFFICER_RESCUE_FRAMES.length];

  const [
    preset,
    allDailyRows,
    allErrorRows,
    scriptRows,
    benchmarkRows,
    recentNewsRows,
    todayVocabRows,
    constitutionTopics,
  ] = await Promise.all([
    ensureUserVocabPreset(userId),
    db
      .select()
      .from(bcsSpeakingDailyLogs)
      .where(eq(bcsSpeakingDailyLogs.userId, userId))
      .orderBy(desc(bcsSpeakingDailyLogs.logDate)),
    db
      .select()
      .from(bcsSpeakingErrorItems)
      .where(eq(bcsSpeakingErrorItems.userId, userId))
      .orderBy(
        asc(bcsSpeakingErrorItems.isMastered),
        asc(bcsSpeakingErrorItems.nextDueLogDate),
        desc(bcsSpeakingErrorItems.createdAt)
      ),
    db
      .select()
      .from(bcsSpeakingVivaScripts)
      .where(eq(bcsSpeakingVivaScripts.userId, userId)),
    db
      .select()
      .from(bcsSpeakingMonthlyBenchmarks)
      .where(eq(bcsSpeakingMonthlyBenchmarks.userId, userId))
      .orderBy(desc(bcsSpeakingMonthlyBenchmarks.benchmarkMonth)),
    db
      .select({
        logDate: bcsNewspaperDailyLogs.logDate,
        englishTitle: bcsNewspaperDailyLogs.englishTitle,
        englishSource: bcsNewspaperDailyLogs.englishSource,
        englishThemeTab: bcsNewspaperDailyLogs.englishThemeTab,
        banglaTitle: bcsNewspaperDailyLogs.banglaTitle,
        banglaSource: bcsNewspaperDailyLogs.banglaSource,
        banglaThemeTab: bcsNewspaperDailyLogs.banglaThemeTab,
        collocations: bcsNewspaperDailyLogs.collocations,
        khataNoteSummary: bcsNewspaperDailyLogs.khataNoteSummary,
      })
      .from(bcsNewspaperDailyLogs)
      .where(eq(bcsNewspaperDailyLogs.userId, userId))
      .orderBy(desc(bcsNewspaperDailyLogs.logDate))
      .limit(5),
    db
      .select({
        headword: bcsVocabNotes.headword,
        collocations: bcsVocabNotes.collocations,
      })
      .from(bcsVocabNotes)
      .where(
        and(
          eq(bcsVocabNotes.userId, userId),
          eq(bcsVocabNotes.tier, "active")
        )
      )
      .orderBy(desc(bcsVocabNotes.createdAt))
      .limit(6),
    loadRecentDecodedConstitutionVivaTopics(userId).catch(() => []),
  ]);

  const campaign = computeSpeakingCampaignPhase(
    preset.campaignStartDate,
    todayLogical
  );

  const newspaperTopics: NewspaperSpeakingCandidate[] = [];
  let recentCount = 0;
  for (const row of recentNewsRows) {
    const colChunks = (row.collocations ?? [])
      .map((c) => c.chunkEn)
      .filter((s) => Boolean(s?.trim()))
      .slice(0, 5);
    if (row.logDate === todayLogical) {
      if (row.englishTitle?.trim()) {
        newspaperTopics.push({
          id: "today_en",
          label: `Today EN${row.englishSource ? ` • ${row.englishSource}` : ""}`,
          logDate: row.logDate,
          isToday: true,
          lang: "en",
          title: row.englishTitle.trim(),
          source: row.englishSource ?? null,
          themeTab: row.englishThemeTab ?? null,
          suggestedDomain: mapNewsThemeTabToVivaDomain(
            row.englishThemeTab,
            weeklySuggestion.vivaDomain
          ),
          collocations: colChunks,
          khataNoteSummary: row.khataNoteSummary ?? null,
        });
      }
      if (row.banglaTitle?.trim()) {
        newspaperTopics.push({
          id: "today_bn",
          label: `Today BN${row.banglaSource ? ` • ${row.banglaSource}` : ""}`,
          logDate: row.logDate,
          isToday: true,
          lang: "bn",
          title: row.banglaTitle.trim(),
          source: row.banglaSource ?? null,
          themeTab: row.banglaThemeTab ?? null,
          suggestedDomain: mapNewsThemeTabToVivaDomain(
            row.banglaThemeTab,
            weeklySuggestion.vivaDomain
          ),
          collocations: colChunks,
          khataNoteSummary: row.khataNoteSummary ?? null,
        });
      }
    } else if (recentCount < 3) {
      const enTitle = row.englishTitle?.trim();
      const bnTitle = row.banglaTitle?.trim();
      if (enTitle || bnTitle) {
        const useEn = Boolean(enTitle);
        newspaperTopics.push({
          id: `recent_${row.logDate}`,
          label: `${row.logDate.slice(5)} Editorial`,
          logDate: row.logDate,
          isToday: false,
          lang: useEn ? "en" : "bn",
          title: (useEn ? enTitle : bnTitle) ?? "",
          source: useEn
            ? (row.englishSource ?? null)
            : (row.banglaSource ?? null),
          themeTab: useEn
            ? (row.englishThemeTab ?? null)
            : (row.banglaThemeTab ?? null),
          suggestedDomain: mapNewsThemeTabToVivaDomain(
            useEn ? row.englishThemeTab : row.banglaThemeTab,
            weeklySuggestion.vivaDomain
          ),
          collocations: colChunks,
          khataNoteSummary: row.khataNoteSummary ?? null,
        });
        recentCount += 1;
      }
    }
  }

  const todayPrimaryNews =
    newspaperTopics.find((t) => t.isToday && t.lang === "en") ??
    newspaperTopics.find((t) => t.isToday) ??
    newspaperTopics[0] ??
    null;

  const todayRow = allDailyRows.find((r) => r.logDate === todayLogical);
  const dailyLog = todayRow
    ? dailyRowToDto(todayRow)
    : emptySpeakingDailyLog(
        todayLogical,
        campaign.phase.defaultRung,
        campaign.phase.defaultEngine,
        weeklySuggestion,
        rescueFrameOfDay.id
      );

  const hasSavedExplicitTopic = Boolean(todayRow?.topicTitle?.trim());
  let topicAutoFilledFromNewspaper = false;
  if (!hasSavedExplicitTopic && todayPrimaryNews) {
    dailyLog.topicTitle = todayPrimaryNews.title;
    dailyLog.vivaDomain = todayPrimaryNews.suggestedDomain;
    topicAutoFilledFromNewspaper = true;
  }

  const allErrors = allErrorRows.map(errorRowToDto);
  const dueErrors = allErrors.filter(
    (e) => !e.isMastered && e.nextDueLogDate <= todayLogical
  );

  const scriptMap = new Map<string, typeof bcsSpeakingVivaScripts.$inferSelect>();
  for (const s of scriptRows) scriptMap.set(s.slotCode, s);

  const scripts: VivaScriptDTO[] = VIVA_SCRIPT_TEMPLATES.map((tpl) => {
    const saved = scriptMap.get(tpl.slotCode);
    return {
      slotCode: tpl.slotCode,
      scriptKind: (saved?.scriptKind as ScriptKind) ?? tpl.scriptKind,
      competencyCategory:
        (saved?.competencyCategory as CompetencyCategory) ??
        tpl.competencyCategory,
      title: saved?.title || tpl.title,
      cueSituation: saved?.cueSituation ?? "",
      cueTask: saved?.cueTask ?? "",
      cueActions: saved?.cueActions ?? "",
      cueResult: saved?.cueResult ?? "",
      rehearsedCount: saved?.rehearsedCount ?? 0,
      lastRehearsedDate: saved?.lastRehearsedDate ?? null,
    };
  });

  const benchmarks: SpeakingBenchmarkDTO[] = benchmarkRows.map((b) => ({
    id: b.id,
    benchmarkMonth: b.benchmarkMonth,
    benchmarkDate: b.benchmarkDate,
    promptUsed: b.promptUsed,
    totalWords2Min: b.totalWords2Min ?? null,
    speechRateWpm: b.speechRateWpm ?? null,
    midClausePauses2s: b.midClausePauses2s ?? null,
    fillersPerMin: b.fillersPerMin ?? null,
    errorFreeClausePct: b.errorFreeClausePct ?? null,
    humanMocksCompletedThisMonth: b.humanMocksCompletedThisMonth,
    comfortScore1To5: b.comfortScore1To5 ?? null,
    notes: b.notes ?? null,
  }));

  let totalSessionsCompleted = 0;
  let totalMinutes = 0;
  for (const r of allDailyRows) {
    if (r.speakingDone || r.monologue321Done || r.liveVivaQaDone || r.neonAuditDone) {
      totalSessionsCompleted += 1;
      totalMinutes +=
        r.speakingDurationSecs > 0
          ? Math.round(r.speakingDurationSecs / 60) + 12
          : r.sessionMode === "mvd_5m"
          ? 5
          : 28;
    }
  }

  const starStoriesCompleted = scripts.filter(
    (s) =>
      s.scriptKind === "star_story" &&
      s.cueSituation.trim().length > 0 &&
      s.cueActions.trim().length > 0
  ).length;
  const identityCardsCompleted = scripts.filter(
    (s) =>
      s.scriptKind === "identity" &&
      s.cueSituation.trim().length > 0 &&
      s.cueTask.trim().length > 0
  ).length;

  const totalHumanMocks = benchmarks.reduce(
    (acc, b) => acc + (b.humanMocksCompletedThisMonth || 0),
    0
  );

  const stats: SpeakingStatsDTO = {
    totalSessionsCompleted,
    estimatedSpeakingHours: Math.round((totalMinutes / 60) * 10) / 10,
    totalDueErrors: dueErrors.length,
    totalActiveErrors: allErrors.filter((e) => !e.isMastered).length,
    totalMasteredErrors: allErrors.filter((e) => e.isMastered).length,
    starStoriesCompleted,
    identityCardsCompleted,
    latestWpm: benchmarks[0]?.speechRateWpm ?? null,
    latestErrorFreePct: benchmarks[0]?.errorFreeClausePct ?? null,
    totalHumanMocks,
  };

  const mergedChunks: string[] = [];
  const seenChunk = new Set<string>();
  for (const c of [
    ...(todayPrimaryNews?.collocations ?? []),
    ...todayVocabRows.map((v) => v.collocations?.[0] || v.headword),
  ]) {
    const clean = c?.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seenChunk.has(key)) continue;
    seenChunk.add(key);
    mergedChunks.push(clean);
  }
  const todayActiveVocabWords = mergedChunks.slice(0, 8);

  return {
    todayLogical,
    campaign,
    vivaProfile: normalizeVivaProfile(rawVivaProfile),
    weeklySuggestion,
    rescueFrameOfDay,
    dailyLog,
    dueErrors,
    allErrors,
    scripts,
    benchmarks,
    newspaperTopics,
    constitutionTopics,
    topicAutoFilledFromNewspaper,
    todayNewspaperTitle: todayPrimaryNews?.title ?? null,
    todayActiveVocabWords,
    stats,
  };
}

export async function loadBcsSpeakingHubSummary(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
) {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);

  const [preset, todayRows, dueErrorRows, allDailyRows, scriptRows, benchRows] =
    await Promise.all([
      ensureUserVocabPreset(userId),
      db
        .select()
        .from(bcsSpeakingDailyLogs)
        .where(
          and(
            eq(bcsSpeakingDailyLogs.userId, userId),
            eq(bcsSpeakingDailyLogs.logDate, todayLogical)
          )
        )
        .limit(1),
      db
        .select({ id: bcsSpeakingErrorItems.id })
        .from(bcsSpeakingErrorItems)
        .where(
          and(
            eq(bcsSpeakingErrorItems.userId, userId),
            eq(bcsSpeakingErrorItems.isMastered, false),
            lte(bcsSpeakingErrorItems.nextDueLogDate, todayLogical)
          )
        ),
      db
        .select({
          speakingDone: bcsSpeakingDailyLogs.speakingDone,
          monologue321Done: bcsSpeakingDailyLogs.monologue321Done,
          neonAuditDone: bcsSpeakingDailyLogs.neonAuditDone,
        })
        .from(bcsSpeakingDailyLogs)
        .where(eq(bcsSpeakingDailyLogs.userId, userId)),
      db
        .select({
          scriptKind: bcsSpeakingVivaScripts.scriptKind,
          cueSituation: bcsSpeakingVivaScripts.cueSituation,
          cueActions: bcsSpeakingVivaScripts.cueActions,
        })
        .from(bcsSpeakingVivaScripts)
        .where(eq(bcsSpeakingVivaScripts.userId, userId)),
      db
        .select({ speechRateWpm: bcsSpeakingMonthlyBenchmarks.speechRateWpm })
        .from(bcsSpeakingMonthlyBenchmarks)
        .where(eq(bcsSpeakingMonthlyBenchmarks.userId, userId))
        .orderBy(desc(bcsSpeakingMonthlyBenchmarks.benchmarkMonth))
        .limit(1),
    ]);

  const campaign = computeSpeakingCampaignPhase(
    preset.campaignStartDate,
    todayLogical
  );
  const t = todayRows[0];

  const blocksDone = t
    ? t.sessionMode === "mvd_5m"
      ? (t.speakingDone ? 1 : 0) + (t.warmupDone ? 1 : 0)
      : (t.warmupDone ? 1 : 0) +
        (t.shadowingDone ? 1 : 0) +
        (t.speakingDone || t.monologue321Done || t.liveVivaQaDone ? 1 : 0) +
        (t.neonAuditDone || t.spokenRepairs3xDone ? 1 : 0)
    : 0;

  const blocksTotal = t?.sessionMode === "mvd_5m" ? 2 : 4;
  const totalSessionsCompleted = allDailyRows.filter(
    (r) => r.speakingDone || r.monologue321Done || r.neonAuditDone
  ).length;
  const starStoriesCompleted = scriptRows.filter(
    (s) =>
      s.scriptKind === "star_story" &&
      Boolean(s.cueSituation?.trim()) &&
      Boolean(s.cueActions?.trim())
  ).length;

  return {
    todayLogical,
    campaign,
    sessionMode: (t?.sessionMode as SpeakingSessionMode) ?? "weekday_30m",
    blocksDone,
    blocksTotal,
    dueErrorsCount: dueErrorRows.length,
    totalSessionsCompleted,
    starStoriesCompleted,
    latestWpm: benchRows[0]?.speechRateWpm ?? null,
    comfortRung: t?.comfortRung ?? campaign.phase.defaultRung,
  };
}
