import { cache } from "react";
import { and, asc, desc, eq } from "drizzle-orm";
import { seededUttoronRoutineUsers } from "./warm-cache";
import { db } from "@/db";
import {
  bcsUttoronCards,
  bcsUttoronDailyLogs,
  bcsUttoronExamLogs,
  bcsUttoronLectureProgress,
  bcsUttoronPresets,
  bcsUttoronRevlogs,
  bcsUttoronRoutineEvents,
  bcsUttoronStagingCards,
  userSettings,
} from "@/db/schema";
import { getLogicalDateString } from "@/lib/utils";
import {
  CardState,
  FSRS6_DEFAULT_PARAMETERS,
  Rating,
  computeTrueRetentionFromRevlogs,
  formatIntervalHuman,
  getStudyDayNumber,
  type AnkiFSRS6Scheduler,
  type Card,
  type CardStateValue,
  type RatingValue,
} from "./fsrs6";
import { lintCardAtomicity } from "./uttoron-bangla";
import {
  UTTORON_BACKLOG_DAILY_CAP,
  UTTORON_BACKLOG_TRIGGER,
  buildUttoronSchedulers,
  computeBpscEvCalibration,
  computeUttoronCampaignState,
  createUttoronExamAwareLoadBalancer,
  getSchedulerForTier,
  resolveUttoronDailyNewCap,
  sortReviewQueue,
  uttoronCardRowToFsrsCard,
} from "./uttoron-fsrs";
import { UTTORON_PART1_ROUTINE_SEED } from "./uttoron-part1-routine";
import {
  UTTORON_ALL_LECTURES,
  UTTORON_LECTURE_MAP,
  UTTORON_SUBJECT_TRACKS,
} from "./uttoron-syllabus";
import type {
  UttoronButtonPreviewDTO,
  UttoronCardCategory,
  UttoronCardDTO,
  UttoronCulturalRiskBand,
  UttoronDailyLogDTO,
  UttoronDayMode,
  UttoronExamLogDTO,
  UttoronHubSummaryDTO,
  UttoronLectureProgressDTO,
  UttoronPresetDTO,
  UttoronPresetTier,
  UttoronQueueItemDTO,
  UttoronRoutineEventDTO,
  UttoronRoutineEventType,
  UttoronStagingCardDTO,
  UttoronStatsDTO,
  UttoronSubjectSlug,
  UttoronTrafficLight,
  UttoronWorkspacePayload,
} from "./uttoron-types";
import { ensureUserVocabPreset } from "./vocab-server";

const LEARN_AHEAD_SECS = 1200;

function isoDateToStudyDay(isoDate: string, timezone = "Asia/Dhaka", rolloverHour = 4): number | null {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  // Noon Dhaka time safely sits inside the study day after 4 AM rollover
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 6, 0, 0));
  return getStudyDayNumber(dt, timezone, rolloverHour);
}

function addDaysIso(isoDate: string, offset: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return dt.toISOString().slice(0, 10);
}

function buildPreviews(
  scheduler: AnkiFSRS6Scheduler,
  card: Card,
  now: Date
): Record<RatingValue, UttoronButtonPreviewDTO> {
  const outcomes = scheduler.preview(card, now);
  const mk = (rating: RatingValue, label: string): UttoronButtonPreviewDTO => {
    const out = outcomes[rating];
    return {
      rating,
      label,
      intervalText: formatIntervalHuman(out.scheduledSecs, out.scheduledDays),
      scheduledDays: out.scheduledDays,
      scheduledSecs: out.scheduledSecs,
    };
  };
  return {
    [Rating.Again]: mk(Rating.Again, "Again"),
    [Rating.Hard]: mk(Rating.Hard, "Hard"),
    [Rating.Good]: mk(Rating.Good, "Good"),
    [Rating.Easy]: mk(Rating.Easy, "Easy"),
  };
}

async function ensureUserUttoronPresetUncached(
  userId: string
): Promise<typeof bcsUttoronPresets.$inferSelect> {
  const existing = await db
    .select()
    .from(bcsUttoronPresets)
    .where(eq(bcsUttoronPresets.userId, userId))
    .limit(1);

  if (existing[0]) return existing[0];

  const vocabPreset = await ensureUserVocabPreset(userId);
  const inserted = await db
    .insert(bcsUttoronPresets)
    .values({
      userId,
      name: "53rd_BCS_Uttoron_Pioneer",
      fsrsVersion: "fsrs-6",
      weights: [...FSRS6_DEFAULT_PARAMETERS],
      desiredRetentionCore: 0.88,
      desiredRetentionConfusion: 0.9,
      maximumInterval: 180,
      learningStepsSecs: [600],
      relearningStepsSecs: [900],
      leechThresholdCore: 6,
      leechThresholdConfusion: 4,
      dailyNewCardsCap: 30,
      hardDeckCeiling: 7500,
      enableFuzz: true,
      campaignStartDate: vocabPreset.campaignStartDate || "2027-01-01",
      campaignMonthsTarget: 12,
      ramadanMode: false,
      backlogRecoveryMode: false,
    })
    .onConflictDoNothing()
    .returning();

  if (inserted[0]) return inserted[0];

  const retry = await db
    .select()
    .from(bcsUttoronPresets)
    .where(eq(bcsUttoronPresets.userId, userId))
    .limit(1);
  return retry[0];
}

export const ensureUserUttoronPreset = cache(ensureUserUttoronPresetUncached);

export async function ensureUserPart1RoutineSeeded(
  userId: string
): Promise<void> {
  if (seededUttoronRoutineUsers.has(userId)) return;
  const existing = await db
    .select({ seedKey: bcsUttoronRoutineEvents.seedKey })
    .from(bcsUttoronRoutineEvents)
    .where(eq(bcsUttoronRoutineEvents.userId, userId));

  const existingKeys = new Set(existing.map((r) => r.seedKey));
  const missing = UTTORON_PART1_ROUTINE_SEED.filter(
    (item) => !existingKeys.has(item.seedKey)
  );
  if (missing.length === 0) {
    seededUttoronRoutineUsers.add(userId);
    return;
  }

  await db
    .insert(bcsUttoronRoutineEvents)
    .values(
      missing.map((item) => ({
        userId,
        seedKey: item.seedKey,
        routinePart: item.routinePart,
        eventDate: item.eventDate,
        dayLabelBn: item.dayLabelBn,
        eventType: item.eventType,
        titleBn: item.titleBn,
        titleEn: item.titleEn,
        lectureCode: item.lectureCode,
        scopeLectureCodes: item.scopeLectureCodes,
        startTimeDhaka: item.startTimeDhaka,
        windowHours: item.windowHours,
        ramadanShifted: item.ramadanShifted,
        mcqCount: item.mcqCount,
        writtenMarks: item.writtenMarks,
        durationMin: item.durationMin,
        loadWeightOverride: item.loadWeightOverride,
        isCompleted: false,
      }))
    )
    .onConflictDoNothing({
      target: [bcsUttoronRoutineEvents.userId, bcsUttoronRoutineEvents.seedKey],
    });
  seededUttoronRoutineUsers.add(userId);
}

export async function buildUttoronLoadBalancerMaps(
  userId: string,
  preset: typeof bcsUttoronPresets.$inferSelect,
  timezone: string,
  rolloverHour: number,
  todayStudyDay: number
): Promise<{
  dueHistogram: Map<number, number>;
  dayWeightMap: Map<number, number>;
}> {
  const [cardRows, routineRows] = await Promise.all([
    db
      .select({
        dueStudyDay: bcsUttoronCards.dueStudyDay,
        state: bcsUttoronCards.state,
        suspended: bcsUttoronCards.suspended,
      })
      .from(bcsUttoronCards)
      .where(eq(bcsUttoronCards.userId, userId)),
    db
      .select({
        eventDate: bcsUttoronRoutineEvents.eventDate,
        eventType: bcsUttoronRoutineEvents.eventType,
        loadWeightOverride: bcsUttoronRoutineEvents.loadWeightOverride,
      })
      .from(bcsUttoronRoutineEvents)
      .where(eq(bcsUttoronRoutineEvents.userId, userId)),
  ]);

  const dueHistogram = new Map<number, number>();
  for (const c of cardRows) {
    if (
      !c.suspended &&
      c.state === CardState.Review &&
      c.dueStudyDay !== null &&
      c.dueStudyDay >= todayStudyDay
    ) {
      dueHistogram.set(
        c.dueStudyDay,
        (dueHistogram.get(c.dueStudyDay) ?? 0) + 1
      );
    }
  }

  const dayWeightMap = new Map<number, number>();
  const weights = preset.easyDayWeights ?? {};

  for (const ev of routineRows) {
    const ord = isoDateToStudyDay(ev.eventDate, timezone, rolloverHour);
    if (ord === null) continue;
    let w = ev.loadWeightOverride ?? null;
    if (w === null) {
      if (ev.eventType === "monthly_exam") w = weights.monthlyExam ?? 0.35;
      else if (ev.eventType === "weekly_exam") w = weights.weeklyExam ?? 0.5;
      else if (ev.eventType === "fortnightly_written") w = 0.65;
    }
    if (w !== null) {
      const prev = dayWeightMap.get(ord);
      dayWeightMap.set(ord, prev !== undefined ? Math.min(prev, w) : w);
    }
  }

  for (const hDate of preset.holidayDates ?? []) {
    const ord = isoDateToStudyDay(hDate, timezone, rolloverHour);
    if (ord !== null) {
      dayWeightMap.set(ord, weights.holiday ?? 0.05);
    }
  }

  return { dueHistogram, dayWeightMap };
}

function normalizeDayMode(raw: string): UttoronDayMode {
  if (
    raw === "exam_confusion_autopsy" ||
    raw === "ramadan_morning" ||
    raw === "emergency_due_only"
  ) {
    return raw;
  }
  return "recorded_pipeline";
}

function presetRowToDto(
  row: typeof bcsUttoronPresets.$inferSelect
): UttoronPresetDTO {
  const ew = row.easyDayWeights ?? {};
  return {
    id: row.id,
    name: row.name,
    desiredRetentionCore: row.desiredRetentionCore,
    desiredRetentionConfusion: row.desiredRetentionConfusion,
    maximumInterval: row.maximumInterval,
    leechThresholdCore: row.leechThresholdCore,
    leechThresholdConfusion: row.leechThresholdConfusion,
    dailyNewCardsCap: row.dailyNewCardsCap,
    hardDeckCeiling: row.hardDeckCeiling,
    enableFuzz: row.enableFuzz,
    campaignStartDate: row.campaignStartDate,
    campaignMonthsTarget: row.campaignMonthsTarget,
    ramadanMode: row.ramadanMode,
    backlogRecoveryMode: row.backlogRecoveryMode,
    easyDayWeights: {
      fri: ew.fri ?? 0.5,
      sat: ew.sat ?? 1.0,
      weeklyExam: ew.weeklyExam ?? 0.5,
      monthlyExam: ew.monthlyExam ?? 0.35,
      holiday: ew.holiday ?? 0.05,
    },
    holidayDates: row.holidayDates ?? [],
    weights: row.weights ?? [...FSRS6_DEFAULT_PARAMETERS],
    lastOptimizedAt: row.lastOptimizedAt ? row.lastOptimizedAt.toISOString() : null,
    optimizedRevlogCount: row.optimizedRevlogCount,
  };
}

function cardRowToDto(
  row: typeof bcsUttoronCards.$inferSelect,
  retrievability: number
): UttoronCardDTO {
  return {
    id: row.id,
    seedCode: row.seedCode ?? null,
    presetTier: (row.presetTier as UttoronPresetTier) || "core_88",
    cardCategory: (row.cardCategory as UttoronCardCategory) || "lecture_fact",
    subjectTrack: (row.subjectTrack as UttoronSubjectSlug) || "bangla_lit",
    lectureCode: row.lectureCode,
    frontPrompt: row.frontPrompt,
    backAnswer: row.backAnswer,
    optionAContrast: row.optionAContrast ?? null,
    distinguishingHook: row.distinguishingHook ?? null,
    sourceRef: row.sourceRef ?? null,
    culturalRiskBand: (row.culturalRiskBand as UttoronCulturalRiskBand) || "C0",
    tags: row.tags ?? [],
    state: row.state as CardStateValue,
    step: row.step ?? null,
    stability: row.stability ?? null,
    difficulty: row.difficulty ?? null,
    dueStudyDay: row.dueStudyDay ?? null,
    scheduledDays: row.scheduledDays,
    reps: row.reps,
    lapses: row.lapses,
    leeched: row.leeched,
    needsLeechRepair: row.needsLeechRepair,
    suspended: row.suspended,
    retrievability: Math.round(retrievability * 1000) / 1000,
    createdLogDate: row.createdLogDate,
  };
}

export async function loadBcsUttoronWorkspaceData(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): Promise<UttoronWorkspacePayload> {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

  const preset = await ensureUserUttoronPreset(userId);
  await ensureUserPart1RoutineSeeded(userId);

  const [
    cardRows,
    stagingRows,
    lectureRows,
    routineRows,
    examRows,
    allDailyRows,
    allRevlogRows,
    userSettingsRows,
  ] = await Promise.all([
    db
      .select()
      .from(bcsUttoronCards)
      .where(eq(bcsUttoronCards.userId, userId))
      .orderBy(desc(bcsUttoronCards.createdAt)),
    db
      .select()
      .from(bcsUttoronStagingCards)
      .where(
        and(
          eq(bcsUttoronStagingCards.userId, userId),
          eq(bcsUttoronStagingCards.status, "pending")
        )
      )
      .orderBy(desc(bcsUttoronStagingCards.createdAt)),
    db
      .select()
      .from(bcsUttoronLectureProgress)
      .where(eq(bcsUttoronLectureProgress.userId, userId)),
    db
      .select()
      .from(bcsUttoronRoutineEvents)
      .where(eq(bcsUttoronRoutineEvents.userId, userId))
      .orderBy(asc(bcsUttoronRoutineEvents.eventDate)),
    db
      .select()
      .from(bcsUttoronExamLogs)
      .where(eq(bcsUttoronExamLogs.userId, userId))
      .orderBy(desc(bcsUttoronExamLogs.examDate), desc(bcsUttoronExamLogs.createdAt)),
    db
      .select()
      .from(bcsUttoronDailyLogs)
      .where(eq(bcsUttoronDailyLogs.userId, userId))
      .orderBy(desc(bcsUttoronDailyLogs.logDate)),
    db
      .select({
        id: bcsUttoronRevlogs.id,
        cardId: bcsUttoronRevlogs.cardId,
        logDate: bcsUttoronRevlogs.logDate,
        rating: bcsUttoronRevlogs.rating,
        elapsedDays: bcsUttoronRevlogs.elapsedDays,
      })
      .from(bcsUttoronRevlogs)
      .where(eq(bcsUttoronRevlogs.userId, userId))
      .orderBy(asc(bcsUttoronRevlogs.reviewedAt)),
    db
      .select({ ramadanMode: userSettings.ramadanMode })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1),
  ]);

  const effectiveRamadanMode = Boolean(
    preset.ramadanMode || userSettingsRows[0]?.ramadanMode
  );
  const campaign = computeUttoronCampaignState(
    preset.campaignStartDate,
    todayLogical,
    effectiveRamadanMode,
    preset.campaignMonthsTarget
  );

  // Lecture Progress Map
  const lectureProgressMap: Record<string, UttoronLectureProgressDTO> = {};
  let lecturesCompletedCount = 0;
  let redTopicsCount = 0;
  let yellowTopicsCount = 0;
  let greenTopicsCount = 0;
  let foundationVideosThisWeek = 0;
  let totalFoundationVideosCleared = 0;

  const weekCutoff = addDaysIso(todayLogical, -6);
  for (const row of lectureRows) {
    totalFoundationVideosCleared += row.foundationVideosUsed;
    const dto: UttoronLectureProgressDTO = {
      lectureCode: row.lectureCode,
      subjectTrack: row.subjectTrack as UttoronSubjectSlug,
      step1VideoWatched: row.step1VideoWatched,
      step2ResearchDone: row.step2ResearchDone,
      step3BookPracticeDone: row.step3BookPracticeDone,
      step4NotesAndHwDone: row.step4NotesAndHwDone,
      step5UttoronExamDone: row.step5UttoronExamDone,
      step6ConfusionKhataDone: row.step6ConfusionKhataDone,
      step7FsrsApproved: row.step7FsrsApproved,
      trafficLight: (row.trafficLight as UttoronTrafficLight) || "unstarted",
      foundationVideosUsed: row.foundationVideosUsed,
      practiceMcqSolved: row.practiceMcqSolved,
      researchLinksNote: row.researchLinksNote ?? null,
      feynmanOutlineMd: row.feynmanOutlineMd ?? null,
      lastStudiedLogDate: row.lastStudiedLogDate ?? null,
      completedLogDate: row.completedLogDate ?? null,
    };
    lectureProgressMap[row.lectureCode] = dto;

    const allSteps =
      dto.step1VideoWatched &&
      dto.step2ResearchDone &&
      dto.step3BookPracticeDone &&
      dto.step4NotesAndHwDone &&
      dto.step5UttoronExamDone &&
      dto.step6ConfusionKhataDone &&
      dto.step7FsrsApproved;
    if (allSteps || dto.completedLogDate) lecturesCompletedCount += 1;

    if (dto.trafficLight === "red") redTopicsCount += 1;
    else if (dto.trafficLight === "yellow") yellowTopicsCount += 1;
    else if (dto.trafficLight === "green") greenTopicsCount += 1;

    if (
      dto.lastStudiedLogDate &&
      dto.lastStudiedLogDate >= weekCutoff
    ) {
      foundationVideosThisWeek += dto.foundationVideosUsed;
    }
  }

  // Pick smart default activeLectureCode: first incomplete routine lecture or BLIT-01
  const firstPendingRoutineClass = routineRows.find(
    (r) =>
      r.eventType === "live_class" &&
      r.lectureCode &&
      !r.isCompleted &&
      !lectureProgressMap[r.lectureCode]?.completedLogDate
  );
  const fallbackLecture =
    firstPendingRoutineClass?.lectureCode ??
    UTTORON_ALL_LECTURES.find((l) => !lectureProgressMap[l.code]?.completedLogDate)
      ?.code ??
    "BLIT-01";

  const todayRow = allDailyRows.find((d) => d.logDate === todayLogical);
  const dailyLog: UttoronDailyLogDTO = todayRow
    ? {
        logDate: todayRow.logDate,
        dayMode: normalizeDayMode(todayRow.dayMode),
        activeLectureCode: todayRow.activeLectureCode || fallbackLecture,
        reviewsCompleted: todayRow.reviewsCompleted,
        newCardsLearned: todayRow.newCardsLearned,
        srsDurationSecs: todayRow.srsDurationSecs,
        preExamPracticeCount: todayRow.preExamPracticeCount,
        confusionKhataAddedCount: todayRow.confusionKhataAddedCount,
        stagingApprovedCount: todayRow.stagingApprovedCount,
        stepFsrsDone: todayRow.stepFsrsDone,
        stepLecturePipelineDone: todayRow.stepLecturePipelineDone,
        stepConfusionHarvestDone: todayRow.stepConfusionHarvestDone,
        dailyNote: todayRow.dailyNote ?? null,
      }
    : {
        logDate: todayLogical,
        dayMode: campaign.recommendedMode,
        activeLectureCode: fallbackLecture,
        reviewsCompleted: 0,
        newCardsLearned: 0,
        srsDurationSecs: 0,
        preExamPracticeCount: 0,
        confusionKhataAddedCount: 0,
        stagingApprovedCount: 0,
        stepFsrsDone: false,
        stepLecturePipelineDone: false,
        stepConfusionHarvestDone: false,
        dailyNote: null,
      };

  // Build Schedulers & Load Balancer Maps
  const dueHistogram = new Map<number, number>();
  for (const c of cardRows) {
    if (
      !c.suspended &&
      c.state === CardState.Review &&
      c.dueStudyDay !== null &&
      c.dueStudyDay >= todayStudyDay
    ) {
      dueHistogram.set(
        c.dueStudyDay,
        (dueHistogram.get(c.dueStudyDay) ?? 0) + 1
      );
    }
  }

  const dayWeightMap = new Map<number, number>();
  const ew = preset.easyDayWeights ?? {};
  const examLabelByDay = new Map<number, string>();
  for (const ev of routineRows) {
    const ord = isoDateToStudyDay(ev.eventDate, timezone, rolloverHour);
    if (ord === null) continue;
    let w = ev.loadWeightOverride ?? null;
    if (w === null) {
      if (ev.eventType === "monthly_exam") w = ew.monthlyExam ?? 0.35;
      else if (ev.eventType === "weekly_exam") w = ew.weeklyExam ?? 0.5;
      else if (ev.eventType === "fortnightly_written") w = 0.65;
    }
    if (w !== null) {
      const prev = dayWeightMap.get(ord);
      dayWeightMap.set(ord, prev !== undefined ? Math.min(prev, w) : w);
    }
    if (
      ev.eventType === "weekly_exam" ||
      ev.eventType === "monthly_exam" ||
      ev.eventType === "fortnightly_written"
    ) {
      const prevLabel = examLabelByDay.get(ord);
      examLabelByDay.set(
        ord,
        prevLabel ? `${prevLabel} + ${ev.titleEn}` : ev.titleEn
      );
    }
  }
  for (const hDate of preset.holidayDates ?? []) {
    const ord = isoDateToStudyDay(hDate, timezone, rolloverHour);
    if (ord !== null) {
      dayWeightMap.set(ord, ew.holiday ?? 0.05);
      examLabelByDay.set(ord, "Holiday / Eid Shield");
    }
  }

  const loadBalancer = createUttoronExamAwareLoadBalancer(
    dueHistogram,
    dayWeightMap,
    todayStudyDay,
    ew.fri ?? 0.5,
    ew.sat ?? 1.0
  );
  const schedulers = buildUttoronSchedulers(
    preset,
    timezone,
    rolloverHour,
    loadBalancer
  );

  // Categorize Cards & Build Queue
  const activeCards: UttoronCardDTO[] = [];
  const leechCards: UttoronCardDTO[] = [];
  const learningDueNow: Array<{ row: typeof bcsUttoronCards.$inferSelect; dto: UttoronCardDTO }> = [];
  const learningAhead: Array<{ row: typeof bcsUttoronCards.$inferSelect; dto: UttoronCardDTO }> = [];
  const reviewDue: Array<{ row: typeof bcsUttoronCards.$inferSelect; dto: UttoronCardDTO }> = [];
  const newCardsPool: Array<{ row: typeof bcsUttoronCards.$inferSelect; dto: UttoronCardDTO }> = [];

  let confusionCardsCount = 0;
  let coreCardsCount = 0;
  let matureCardsCount = 0;
  let leechCount = 0;
  let rSum = 0;
  let rCount = 0;

  const subjectCounts: UttoronStatsDTO["subjectCounts"] = {};
  for (const subj of UTTORON_SUBJECT_TRACKS) {
    subjectCounts[subj.slug] = {
      activeCards: 0,
      confusionCards: 0,
      budget: subj.totalCorpusBudget,
      lecturesCompleted: 0,
      lecturesTotal: subj.liveLectureCount + subj.writtenIntensiveCount,
    };
  }
  for (const l of UTTORON_ALL_LECTURES) {
    const prog = lectureProgressMap[l.code];
    if (prog?.completedLogDate && subjectCounts[l.subjectTrack]) {
      subjectCounts[l.subjectTrack].lecturesCompleted += 1;
    }
  }

  for (const row of cardRows) {
    const scheduler = getSchedulerForTier(schedulers, row.presetTier);
    const fsrsCard = uttoronCardRowToFsrsCard(row);
    const r =
      row.stability !== null && row.lastReviewAt !== null
        ? scheduler.getCardRetrievability(fsrsCard, now)
        : 0;
    const dto = cardRowToDto(row, r);
    activeCards.push(dto);

    if (row.needsLeechRepair || row.leeched) {
      leechCount += 1;
      leechCards.push(dto);
    }

    if (!row.suspended) {
      if (dto.presetTier === "confusion_90") confusionCardsCount += 1;
      else coreCardsCount += 1;

      if ((row.stability ?? 0) >= 21) matureCardsCount += 1;
      if (row.stability !== null && row.lastReviewAt !== null) {
        rSum += r;
        rCount += 1;
      }

      if (subjectCounts[dto.subjectTrack]) {
        subjectCounts[dto.subjectTrack].activeCards += 1;
        if (dto.presetTier === "confusion_90") {
          subjectCounts[dto.subjectTrack].confusionCards += 1;
        }
      }

      const isBuried =
        row.buriedUntilStudyDay !== null &&
        row.buriedUntilStudyDay > todayStudyDay;

      if (
        row.state === CardState.Learning ||
        row.state === CardState.Relearning
      ) {
        if (row.dueAt.getTime() <= now.getTime()) {
          learningDueNow.push({ row, dto });
        } else if (
          row.dueAt.getTime() <=
          now.getTime() + LEARN_AHEAD_SECS * 1000
        ) {
          learningAhead.push({ row, dto });
        }
        continue;
      }

      if (row.state === CardState.Review) {
        if (!isBuried && scheduler.isCardDue(fsrsCard, now, 0)) {
          reviewDue.push({ row, dto });
        }
        continue;
      }

      if (row.state === CardState.New && !isBuried) {
        newCardsPool.push({ row, dto });
      }
    }
  }

  const backlogRecoveryActive =
    preset.backlogRecoveryMode ||
    reviewDue.length + dailyLog.reviewsCompleted > UTTORON_BACKLOG_TRIGGER;

  const sortedReviews = sortReviewQueue(
    reviewDue.map((item) => ({ ...item.dto, _row: item.row })),
    backlogRecoveryActive
  );

  const effectiveReviews = backlogRecoveryActive
    ? sortedReviews.slice(
        0,
        Math.max(0, UTTORON_BACKLOG_DAILY_CAP - dailyLog.reviewsCompleted)
      )
    : sortedReviews;

  const newAllowance = resolveUttoronDailyNewCap({
    dailyNewCardsCap: preset.dailyNewCardsCap,
    hardDeckCeiling: preset.hardDeckCeiling,
    backlogRecoveryActive,
    dayMode: dailyLog.dayMode,
    ramadanMode: effectiveRamadanMode,
    campaignMonth: campaign.campaignMonth,
    campaignMonthsTarget: preset.campaignMonthsTarget,
    totalActiveCards: cardRows.filter((c) => !c.suspended).length,
    newCardsLearnedToday: dailyLog.newCardsLearned,
  });

  // Prioritize Confusion Khata new cards, then active lecture new cards
  const sortedNew = [...newCardsPool].sort((a, b) => {
    const aConf = a.dto.presetTier === "confusion_90" ? 0 : 1;
    const bConf = b.dto.presetTier === "confusion_90" ? 0 : 1;
    if (aConf !== bConf) return aConf - bConf;
    const aLec = a.dto.lectureCode === dailyLog.activeLectureCode ? 0 : 1;
    const bLec = b.dto.lectureCode === dailyLog.activeLectureCode ? 0 : 1;
    return aLec - bLec;
  });

  const allowedNew = sortedNew.slice(0, newAllowance);

  // Build unified queue: due intraday -> due reviews (capped in recovery) -> allowed new -> learn-ahead fallback
  const combinedRows: Array<{
    row: typeof bcsUttoronCards.$inferSelect;
    dto: UttoronCardDTO;
  }> = [
    ...learningDueNow.sort(
      (a, b) => a.row.dueAt.getTime() - b.row.dueAt.getTime()
    ),
    ...effectiveReviews.map((s) => ({
      row: s._row,
      dto: s as UttoronCardDTO,
    })),
    ...allowedNew,
  ];

  const usingLearnAhead =
    combinedRows.length === 0 && learningAhead.length > 0;
  if (usingLearnAhead) {
    combinedRows.push(
      ...learningAhead.sort(
        (a, b) => a.row.dueAt.getTime() - b.row.dueAt.getTime()
      )
    );
  }

  const remainingBacklogBudget = Math.max(
    0,
    UTTORON_BACKLOG_DAILY_CAP - dailyLog.reviewsCompleted
  );
  const queueSlice = backlogRecoveryActive
    ? combinedRows.slice(0, remainingBacklogBudget)
    : combinedRows;

  const queue: UttoronQueueItemDTO[] = queueSlice.map(({ row, dto }) => {
    const scheduler = getSchedulerForTier(schedulers, row.presetTier);
    const fsrsCard = uttoronCardRowToFsrsCard(row);
    return {
      ...dto,
      previews: buildPreviews(scheduler, fsrsCard, now),
    };
  });

  const confusionDueCount = combinedRows.filter(
    (c) => c.dto.presetTier === "confusion_90"
  ).length;

  // Today's forecast bar includes overdue Review cards + intraday Learning/Relearning due today
  let todayForecastDueCount = 0;
  for (const c of cardRows) {
    if (c.suspended) continue;
    if (c.state === CardState.Review) {
      if (
        (c.dueStudyDay !== null && c.dueStudyDay <= todayStudyDay) ||
        (c.dueStudyDay === null && c.dueAt.getTime() <= now.getTime())
      ) {
        todayForecastDueCount += 1;
      }
    } else if (
      c.state === CardState.Learning ||
      c.state === CardState.Relearning
    ) {
      if (getStudyDayNumber(c.dueAt, timezone, rolloverHour) <= todayStudyDay) {
        todayForecastDueCount += 1;
      }
    }
  }

  // 14-Day Forecast
  const forecast14Days: UttoronStatsDTO["forecast14Days"] = [];
  for (let offset = 0; offset < 14; offset++) {
    const dateIso = addDaysIso(todayLogical, offset);
    const ord = todayStudyDay + offset;
    const explicitWeight = dayWeightMap.get(ord);
    const dow = (((ord + 4) % 7) + 7) % 7;
    const dayWeight =
      explicitWeight ??
      (dow === 5 ? ew.fri ?? 0.5 : dow === 6 ? ew.sat ?? 1.0 : 1.0);
    forecast14Days.push({
      dayOffset: offset,
      dateIso,
      label: dateIso.slice(5),
      dueCount:
        offset === 0 ? todayForecastDueCount : dueHistogram.get(ord) ?? 0,
      dayWeight,
      examLabel: examLabelByDay.get(ord) ?? null,
    });
  }

  // Staging DTOs
  const stagingCards: UttoronStagingCardDTO[] = stagingRows.map((s) => {
    const lint = lintCardAtomicity(
      s.frontPrompt,
      s.backAnswer,
      s.subjectTrack as UttoronSubjectSlug
    );
    return {
      id: s.id,
      subjectTrack: s.subjectTrack as UttoronSubjectSlug,
      lectureCode: s.lectureCode,
      cardCategory: s.cardCategory as UttoronCardCategory,
      targetPreset: s.targetPreset as UttoronPresetTier,
      frontPrompt: s.frontPrompt,
      backAnswer: s.backAnswer,
      optionAContrast: s.optionAContrast ?? null,
      distinguishingHook: s.distinguishingHook ?? null,
      sourceQuote: s.sourceQuote ?? null,
      culturalRiskBand: (s.culturalRiskBand as UttoronCulturalRiskBand) || lint.culturalRiskBand,
      humanVerified: s.humanVerified,
      status: (s.status as "pending" | "approved" | "rejected") || "pending",
      wordCountWarning: lint.wordCountWarning,
      listWarning: lint.listWarning,
      createdAt: s.createdAt.toISOString(),
    };
  });

  const routineEvents: UttoronRoutineEventDTO[] = routineRows.map((r) => ({
    id: r.id,
    seedKey: r.seedKey,
    routinePart: r.routinePart,
    eventDate: r.eventDate,
    dayLabelBn: r.dayLabelBn ?? null,
    eventType: (r.eventType as UttoronRoutineEventType) || "live_class",
    titleBn: r.titleBn,
    titleEn: r.titleEn,
    lectureCode: r.lectureCode ?? null,
    scopeLectureCodes: r.scopeLectureCodes ?? [],
    startTimeDhaka: r.startTimeDhaka,
    windowHours: r.windowHours ?? null,
    ramadanShifted: r.ramadanShifted,
    mcqCount: r.mcqCount ?? null,
    writtenMarks: r.writtenMarks ?? null,
    durationMin: r.durationMin ?? null,
    loadWeightOverride: r.loadWeightOverride ?? null,
    isCompleted: r.isCompleted,
    completedLogDate: r.completedLogDate ?? null,
    personalNote: r.personalNote ?? null,
  }));

  const examLogs: UttoronExamLogDTO[] = examRows.map((e) => ({
    id: e.id,
    routineEventId: e.routineEventId ?? null,
    examDate: e.examDate,
    examTitle: e.examTitle,
    examKind: e.examKind,
    totalQuestions: e.totalQuestions,
    sureAttempted: e.sureAttempted,
    sureCorrect: e.sureCorrect,
    fiftyFiftyAttempted: e.fiftyFiftyAttempted,
    fiftyFiftyCorrect: e.fiftyFiftyCorrect,
    oneElimAttempted: e.oneElimAttempted,
    oneElimCorrect: e.oneElimCorrect,
    blindGuessAttempted: e.blindGuessAttempted,
    blindGuessCorrect: e.blindGuessCorrect,
    optionConfusionCount: e.optionConfusionCount,
    unseenQuestionCount: e.unseenQuestionCount,
    sillyMisreadCount: e.sillyMisreadCount,
    confusionCardsCreated: e.confusionCardsCreated,
    netScore: e.netScore,
    reflectionNote: e.reflectionNote ?? null,
  }));

  const evCalibration = computeBpscEvCalibration(examRows);

  const trueRetention = computeTrueRetentionFromRevlogs(allRevlogRows);
  const canUndoToday = allRevlogRows.some((r) => r.logDate === todayLogical);

  const stats: UttoronStatsDTO = {
    totalActiveCards: cardRows.filter((c) => !c.suspended).length,
    confusionCardsCount,
    coreCardsCount,
    matureCardsCount,
    leechCount,
    pendingStagingCount: stagingCards.length,
    averagePredictedRecall:
      rCount > 0 ? Math.round((rSum / rCount) * 100) : 100,
    trueRetentionPct: trueRetention.trueRetentionPct,
    trueRetentionSampleSize: trueRetention.totalCount,
    totalReviewsAllTime: allRevlogRows.length,
    lecturesCompletedCount,
    lecturesTotalCount: UTTORON_ALL_LECTURES.length,
    redTopicsCount,
    yellowTopicsCount,
    greenTopicsCount,
    foundationVideosThisWeek,
    totalFoundationVideosCleared,
    queueCounts: {
      learningDue: usingLearnAhead
        ? learningAhead.length
        : learningDueNow.length,
      reviewDue: effectiveReviews.length,
      newAvailable: allowedNew.length,
      totalOverdueReviews: reviewDue.length,
      confusionDue: confusionDueCount,
    },
    subjectCounts,
    forecast14Days,
    evCalibration,
  };

  return {
    todayLogical,
    todayStudyDay,
    campaign,
    preset: {
      ...presetRowToDto(preset),
      ramadanMode: effectiveRamadanMode,
    },
    dailyLog,
    queue,
    activeCards,
    stagingCards,
    leechCards,
    lectureProgressMap,
    routineEvents,
    examLogs,
    stats,
    canUndoToday,
  };
}

export async function loadBcsUttoronHubSummaryLegacy(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): Promise<UttoronHubSummaryDTO> {
  const ws = await loadBcsUttoronWorkspaceData(userId, timezone, rolloverHour);
  const stepsDone = [
    ws.dailyLog.stepFsrsDone,
    ws.dailyLog.stepLecturePipelineDone,
    ws.dailyLog.stepConfusionHarvestDone,
  ].filter(Boolean).length;

  return {
    campaign: ws.campaign,
    campaignStartDate: ws.preset.campaignStartDate,
    campaignMonthsTarget: ws.preset.campaignMonthsTarget,
    dayMode: ws.dailyLog.dayMode,
    effectiveRamadanMode: ws.preset.ramadanMode,
    stepsDone,
    stepsTotal: 3,
    dueCardsCount: ws.queue.length,
    confusionDueCount: ws.stats.queueCounts.confusionDue,
    totalCards: ws.stats.totalActiveCards,
    confusionCardsCount: ws.stats.confusionCardsCount,
    pendingStagingCount: ws.stats.pendingStagingCount,
    lecturesCompletedCount: ws.stats.lecturesCompletedCount,
    lecturesTotalCount: ws.stats.lecturesTotalCount,
    totalFoundationVideosCleared: ws.stats.totalFoundationVideosCleared,
    activeLectureCode: ws.dailyLog.activeLectureCode,
    averagePredictedRecall: ws.stats.averagePredictedRecall,
    backlogRecoveryActive:
      ws.preset.backlogRecoveryMode ||
      ws.stats.queueCounts.totalOverdueReviews > UTTORON_BACKLOG_TRIGGER,
  };
}

/**
 * Enforces both the 7,500-card global hard deck ceiling and per-lecture core card
 * quotas across single, bulk pipe, Neon paste, and Staging Inbox approvals.
 */
export async function checkUttoronInsertionQuotas(params: {
  userId: string;
  preset: typeof bcsUttoronPresets.$inferSelect;
  incoming: ReadonlyArray<{ lectureCode: string; cardCategory: string }>;
  bypassQuota?: boolean;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (params.bypassQuota) return { ok: true };

  const existingRows = await db
    .select({
      lectureCode: bcsUttoronCards.lectureCode,
      cardCategory: bcsUttoronCards.cardCategory,
    })
    .from(bcsUttoronCards)
    .where(
      and(
        eq(bcsUttoronCards.userId, params.userId),
        eq(bcsUttoronCards.suspended, false)
      )
    );

  if (existingRows.length + params.incoming.length > params.preset.hardDeckCeiling) {
    return {
      ok: false,
      error: `Hard Deck Ceiling (${params.preset.hardDeckCeiling} active cards) would be exceeded (${existingRows.length} + ${params.incoming.length}). Suspend low-yield trivia or route drafts to Staging Inbox.`,
    };
  }

  const incomingCoreByLec = new Map<string, number>();
  for (const item of params.incoming) {
    if (
      item.cardCategory === "lecture_fact" ||
      item.cardCategory === "cloze_fact"
    ) {
      incomingCoreByLec.set(
        item.lectureCode,
        (incomingCoreByLec.get(item.lectureCode) ?? 0) + 1
      );
    }
  }

  for (const [lecCode, addCount] of incomingCoreByLec.entries()) {
    const spec = UTTORON_LECTURE_MAP[lecCode];
    if (!spec) continue;
    const existingCore = existingRows.filter(
      (r) =>
        r.lectureCode === lecCode &&
        (r.cardCategory === "lecture_fact" || r.cardCategory === "cloze_fact")
    ).length;
    if (existingCore + addCount > spec.maxCardQuota) {
      return {
        ok: false,
        error: `Lecture Quota Reached (${existingCore}/${spec.maxCardQuota} core cards for ${lecCode}; tried to add ${addCount}). Route drafts to Staging Inbox to curate high-yield atoms, or save mistakes as Confusion Khata.`,
      };
    }
  }

  return { ok: true };
}


/**
 * Lean hub summary: column-only queries (no card text, revlogs, exam logs, or routine payloads).
 * Returns the exact same `UttoronHubSummaryDTO` as the full workspace-derived summary.
 */
export async function loadBcsUttoronHubSummary(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): Promise<UttoronHubSummaryDTO> {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

  const preset = await ensureUserUttoronPreset(userId);
  await ensureUserPart1RoutineSeeded(userId);

  const [cardRows, stagingRows, lectureRows, routineRows, todayRows, settingsRows] =
    await Promise.all([
      db
        .select({
          id: bcsUttoronCards.id,
          presetTier: bcsUttoronCards.presetTier,
          state: bcsUttoronCards.state,
          step: bcsUttoronCards.step,
          stability: bcsUttoronCards.stability,
          difficulty: bcsUttoronCards.difficulty,
          dueAt: bcsUttoronCards.dueAt,
          dueStudyDay: bcsUttoronCards.dueStudyDay,
          buriedUntilStudyDay: bcsUttoronCards.buriedUntilStudyDay,
          lastReviewAt: bcsUttoronCards.lastReviewAt,
          scheduledDays: bcsUttoronCards.scheduledDays,
          reps: bcsUttoronCards.reps,
          lapses: bcsUttoronCards.lapses,
          leeched: bcsUttoronCards.leeched,
          suspended: bcsUttoronCards.suspended,
        })
        .from(bcsUttoronCards)
        .where(eq(bcsUttoronCards.userId, userId)),
      db
        .select({ id: bcsUttoronStagingCards.id })
        .from(bcsUttoronStagingCards)
        .where(
          and(
            eq(bcsUttoronStagingCards.userId, userId),
            eq(bcsUttoronStagingCards.status, "pending")
          )
        ),
      db
        .select({
          lectureCode: bcsUttoronLectureProgress.lectureCode,
          step1VideoWatched: bcsUttoronLectureProgress.step1VideoWatched,
          step2ResearchDone: bcsUttoronLectureProgress.step2ResearchDone,
          step3BookPracticeDone:
            bcsUttoronLectureProgress.step3BookPracticeDone,
          step4NotesAndHwDone: bcsUttoronLectureProgress.step4NotesAndHwDone,
          step5UttoronExamDone: bcsUttoronLectureProgress.step5UttoronExamDone,
          step6ConfusionKhataDone:
            bcsUttoronLectureProgress.step6ConfusionKhataDone,
          step7FsrsApproved: bcsUttoronLectureProgress.step7FsrsApproved,
          completedLogDate: bcsUttoronLectureProgress.completedLogDate,
          foundationVideosUsed: bcsUttoronLectureProgress.foundationVideosUsed,
        })
        .from(bcsUttoronLectureProgress)
        .where(eq(bcsUttoronLectureProgress.userId, userId)),
      db
        .select({
          eventType: bcsUttoronRoutineEvents.eventType,
          lectureCode: bcsUttoronRoutineEvents.lectureCode,
          isCompleted: bcsUttoronRoutineEvents.isCompleted,
        })
        .from(bcsUttoronRoutineEvents)
        .where(eq(bcsUttoronRoutineEvents.userId, userId))
        .orderBy(asc(bcsUttoronRoutineEvents.eventDate)),
      db
        .select({
          dayMode: bcsUttoronDailyLogs.dayMode,
          activeLectureCode: bcsUttoronDailyLogs.activeLectureCode,
          reviewsCompleted: bcsUttoronDailyLogs.reviewsCompleted,
          newCardsLearned: bcsUttoronDailyLogs.newCardsLearned,
          stepFsrsDone: bcsUttoronDailyLogs.stepFsrsDone,
          stepLecturePipelineDone: bcsUttoronDailyLogs.stepLecturePipelineDone,
          stepConfusionHarvestDone:
            bcsUttoronDailyLogs.stepConfusionHarvestDone,
        })
        .from(bcsUttoronDailyLogs)
        .where(
          and(
            eq(bcsUttoronDailyLogs.userId, userId),
            eq(bcsUttoronDailyLogs.logDate, todayLogical)
          )
        )
        .limit(1),
      db
        .select({ ramadanMode: userSettings.ramadanMode })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1),
    ]);

  const effectiveRamadanMode = Boolean(
    preset.ramadanMode || settingsRows[0]?.ramadanMode
  );
  const campaign = computeUttoronCampaignState(
    preset.campaignStartDate,
    todayLogical,
    effectiveRamadanMode,
    preset.campaignMonthsTarget
  );

  const completedLectures = new Set<string>();
  let lecturesCompletedCount = 0;
  let totalFoundationVideosCleared = 0;
  for (const row of lectureRows) {
    totalFoundationVideosCleared += row.foundationVideosUsed;
    const allSteps =
      row.step1VideoWatched &&
      row.step2ResearchDone &&
      row.step3BookPracticeDone &&
      row.step4NotesAndHwDone &&
      row.step5UttoronExamDone &&
      row.step6ConfusionKhataDone &&
      row.step7FsrsApproved;
    if (allSteps || row.completedLogDate) {
      lecturesCompletedCount += 1;
    }
    if (row.completedLogDate) completedLectures.add(row.lectureCode);
  }

  const todayRow = todayRows[0];
  let activeLectureCode = todayRow?.activeLectureCode || "";
  if (!activeLectureCode) {
    const firstPending = routineRows.find(
      (r) =>
        r.eventType === "live_class" &&
        r.lectureCode &&
        !r.isCompleted &&
        !completedLectures.has(r.lectureCode)
    );
    activeLectureCode =
      firstPending?.lectureCode ??
      UTTORON_ALL_LECTURES.find((l) => !completedLectures.has(l.code))?.code ??
      "BLIT-01";
  }

  const dayMode = todayRow
    ? normalizeDayMode(todayRow.dayMode)
    : campaign.recommendedMode;
  const reviewsCompleted = todayRow?.reviewsCompleted ?? 0;
  const newCardsLearned = todayRow?.newCardsLearned ?? 0;

  const schedulers = buildUttoronSchedulers(preset, timezone, rolloverHour);

  let totalActiveCards = 0;
  let confusionCardsCount = 0;
  let rSum = 0;
  let rCount = 0;

  const learningDueNow: Array<{ presetTier: string }> = [];
  const learningAhead: Array<{ presetTier: string }> = [];
  const reviewDue: Array<{ presetTier: UttoronPresetTier; retrievability: number }> = [];
  const newCardsPool: Array<{ presetTier: string }> = [];

  for (const row of cardRows) {
    if (row.suspended) continue;
    totalActiveCards += 1;
    if (row.presetTier === "confusion_90") confusionCardsCount += 1;

    const scheduler = getSchedulerForTier(schedulers, row.presetTier);
    const fsrsCard: Card = {
      id: row.id,
      state: row.state as CardStateValue,
      step: row.step,
      stability: row.stability,
      difficulty: row.difficulty,
      dueAt: row.dueAt,
      dueStudyDay: row.dueStudyDay,
      lastReviewAt: row.lastReviewAt,
      scheduledDays: row.scheduledDays,
      reps: row.reps,
      lapses: row.lapses,
      leeched: row.leeched,
    };
    const hasMemory = row.stability !== null && row.lastReviewAt !== null;
    const r = hasMemory ? scheduler.getCardRetrievability(fsrsCard, now) : 0;
    if (hasMemory) {
      rSum += r;
      rCount += 1;
    }

    const isBuried =
      row.buriedUntilStudyDay !== null &&
      row.buriedUntilStudyDay > todayStudyDay;

    if (
      row.state === CardState.Learning ||
      row.state === CardState.Relearning
    ) {
      if (row.dueAt.getTime() <= now.getTime()) {
        learningDueNow.push({ presetTier: row.presetTier });
      } else if (
        row.dueAt.getTime() <=
        now.getTime() + LEARN_AHEAD_SECS * 1000
      ) {
        learningAhead.push({ presetTier: row.presetTier });
      }
      continue;
    }

    if (row.state === CardState.Review) {
      if (!isBuried && scheduler.isCardDue(fsrsCard, now, 0)) {
        reviewDue.push({
          presetTier:
            row.presetTier === "confusion_90" ? "confusion_90" : "core_88",
          retrievability: r,
        });
      }
      continue;
    }

    if (row.state === CardState.New && !isBuried) {
      newCardsPool.push({ presetTier: row.presetTier });
    }
  }

  const backlogRecoveryActive =
    preset.backlogRecoveryMode ||
    reviewDue.length + reviewsCompleted > UTTORON_BACKLOG_TRIGGER;

  const sortedReviews = sortReviewQueue(reviewDue, backlogRecoveryActive);
  const effectiveReviews = backlogRecoveryActive
    ? sortedReviews.slice(
        0,
        Math.max(0, UTTORON_BACKLOG_DAILY_CAP - reviewsCompleted)
      )
    : sortedReviews;

  const newAllowance = resolveUttoronDailyNewCap({
    dailyNewCardsCap: preset.dailyNewCardsCap,
    hardDeckCeiling: preset.hardDeckCeiling,
    backlogRecoveryActive,
    dayMode,
    ramadanMode: effectiveRamadanMode,
    campaignMonth: campaign.campaignMonth,
    campaignMonthsTarget: preset.campaignMonthsTarget,
    totalActiveCards,
    newCardsLearnedToday: newCardsLearned,
  });

  const sortedNew = [...newCardsPool].sort((a, b) => {
    const aConf = a.presetTier === "confusion_90" ? 0 : 1;
    const bConf = b.presetTier === "confusion_90" ? 0 : 1;
    return aConf - bConf;
  });
  const allowedNew = sortedNew.slice(0, newAllowance);

  const combined: Array<{ presetTier: string }> = [
    ...learningDueNow,
    ...effectiveReviews,
    ...allowedNew,
  ];
  if (combined.length === 0 && learningAhead.length > 0) {
    combined.push(...learningAhead);
  }

  const queueLength = backlogRecoveryActive
    ? Math.min(
        combined.length,
        Math.max(0, UTTORON_BACKLOG_DAILY_CAP - reviewsCompleted)
      )
    : combined.length;

  const confusionDueCount = combined.filter(
    (c) => c.presetTier === "confusion_90"
  ).length;

  const stepsDone = todayRow
    ? [
        todayRow.stepFsrsDone,
        todayRow.stepLecturePipelineDone,
        todayRow.stepConfusionHarvestDone,
      ].filter(Boolean).length
    : 0;

  return {
    campaign,
    campaignStartDate: preset.campaignStartDate,
    campaignMonthsTarget: preset.campaignMonthsTarget,
    dayMode,
    effectiveRamadanMode,
    stepsDone,
    stepsTotal: 3,
    dueCardsCount: queueLength,
    confusionDueCount,
    totalCards: totalActiveCards,
    confusionCardsCount,
    pendingStagingCount: stagingRows.length,
    lecturesCompletedCount,
    lecturesTotalCount: UTTORON_ALL_LECTURES.length,
    totalFoundationVideosCleared,
    activeLectureCode,
    averagePredictedRecall:
      rCount > 0 ? Math.round((rSum / rCount) * 100) : 100,
    backlogRecoveryActive,
  };
}
