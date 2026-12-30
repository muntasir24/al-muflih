import { cache } from "react";
import { and, asc, desc, eq } from "drizzle-orm";
import { seededConstitutionUsers } from "./warm-cache";
import { db } from "@/db";
import {
  bcsConstitutionCards,
  bcsConstitutionDailyLogs,
  bcsConstitutionPresets,
  bcsConstitutionRevlogs,
  bcsConstitutionUnitProgress,
  bcsConstitutionWrittenLogs,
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
  type RatingValue,
} from "./fsrs6";
import {
  createDeterministicLoadBalancer,
  ensureUserVocabPreset,
} from "./vocab-server";
import {
  CONSTITUTION_BACKLOG_REVIEW_CAP,
  computeConstitutionCampaignState,
  constCardRowToFsrsCard,
  resolveConstitutionDailyNewCap,
  toConstitutionScheduler,
} from "./constitution-fsrs";
import {
  getAllArticleIndexItems,
  getArticlesForUnit,
} from "./constitution/corpus-access";
import { getUnitSpec } from "./constitution/curriculum-150-units";
import { buildDailyStudyMcqs } from "./constitution/quiz-builder";
import { TIER_A_ARTICLE_KEYS } from "./constitution/living-law-overlays";
import { CONSTITUTION_SEED_CARDS } from "./constitution/seed-cards-830";
import type {
  ConstButtonPreviewDTO,
  ConstSessionMode,
  ConstitutionCardDTO,
  ConstitutionDailyLogDTO,
  ConstitutionQueueItemDTO,
  ConstitutionStatsDTO,
  ConstitutionUnitProgressDTO,
  ConstitutionWorkspacePayload,
  ConstitutionWrittenLogDTO,
  LivingLawStatus,
} from "./constitution-types";

const LEARN_AHEAD_SECS = 1200; // 20-min Anki learn-ahead

function buildPreviews(
  scheduler: AnkiFSRS6Scheduler,
  card: Card,
  now: Date
): Record<RatingValue, ConstButtonPreviewDTO> {
  const outcomes = scheduler.preview(card, now);
  const mk = (rating: RatingValue, label: string): ConstButtonPreviewDTO => {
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

async function ensureUserConstitutionPresetUncached(
  userId: string
): Promise<typeof bcsConstitutionPresets.$inferSelect> {
  const existing = await db
    .select()
    .from(bcsConstitutionPresets)
    .where(eq(bcsConstitutionPresets.userId, userId))
    .limit(1);

  if (existing[0]) return existing[0];

  const vocabPreset = await ensureUserVocabPreset(userId);
  const inserted = await db
    .insert(bcsConstitutionPresets)
    .values({
      userId,
      name: "53BCS::Constitution",
      fsrsVersion: "fsrs-6",
      weights: [...FSRS6_DEFAULT_PARAMETERS],
      desiredRetention: 0.9,
      maximumInterval: 365,
      learningStepsSecs: [60, 600],
      relearningStepsSecs: [600],
      leechThreshold: 3,
      dailyNewCardsCap: 6,
      hardDeckCeiling: 850,
      enableFuzz: true,
      campaignStartDate: vocabPreset.campaignStartDate || "2027-01-01",
      backlogRecoveryMode: false,
    })
    .onConflictDoNothing()
    .returning();

  if (inserted[0]) return inserted[0];

  const retry = await db
    .select()
    .from(bcsConstitutionPresets)
    .where(eq(bcsConstitutionPresets.userId, userId))
    .limit(1);
  return retry[0];
}

export const ensureUserConstitutionPreset = cache(
  ensureUserConstitutionPresetUncached
);

export async function ensureConstitutionSeedCards(
  userId: string,
  presetId: string
): Promise<void> {
  if (seededConstitutionUsers.has(userId)) return;
  const existing = await db
    .select({ seedCode: bcsConstitutionCards.seedCode })
    .from(bcsConstitutionCards)
    .where(eq(bcsConstitutionCards.userId, userId));

  const existingSeeds = new Set(
    existing.map((r) => r.seedCode).filter((s): s is string => Boolean(s))
  );
  const missing = CONSTITUTION_SEED_CARDS.filter(
    (s) => !existingSeeds.has(s.seedCode)
  );
  if (missing.length === 0) {
    seededConstitutionUsers.add(userId);
    return;
  }

  const CHUNK = 100;
  for (let i = 0; i < missing.length; i += CHUNK) {
    const slice = missing.slice(i, i + CHUNK);
    await db
      .insert(bcsConstitutionCards)
      .values(
        slice.map((s) => ({
          userId,
          presetId,
          seedCode: s.seedCode,
          unitNumber: s.unitNumber,
          articleKey: s.articleKey,
          partNumber: s.partNumber,
          tier: s.tier,
          cardTag: s.cardTag,
          direction: s.direction,
          frontPromptBn: s.frontPromptBn,
          frontPromptEn: s.frontPromptEn,
          backAnswerBn: s.backAnswerBn,
          backAnswerEn: s.backAnswerEn,
          elaborationWhyHook: s.elaborationWhyHook ?? null,
          trapContrastNote: s.trapContrastNote ?? null,
          livingLawBadge: s.livingLawBadge ?? null,
          unlocked: false,
        }))
      )
      .onConflictDoNothing({
        target: [bcsConstitutionCards.userId, bcsConstitutionCards.seedCode],
      });
  }
  seededConstitutionUsers.add(userId);
}

function normalizeSessionMode(raw: string): ConstSessionMode {
  if (
    raw === "production_essay_45m" ||
    raw === "day6_synthesis_45m" ||
    raw === "day7_audit_45m" ||
    raw === "prelim_sprint_45m" ||
    raw === "mvd_12m"
  ) {
    return raw;
  }
  return "regular_45m";
}

function emptyDailyLog(
  logDate: string,
  sessionMode: ConstSessionMode,
  activeUnitNumber: number
): ConstitutionDailyLogDTO {
  return {
    logDate,
    sessionMode,
    activeUnitNumber,
    reviewsCompleted: 0,
    newCardsLearned: 0,
    srsDurationSecs: 0,
    block1Done: false,
    decodedArticleKeys: [],
    twoColumnFoldPassed: false,
    shadhuTermsChecked: 0,
    redPenVerified: false,
    handwrittenMarginLineDone: false,
    block2Done: false,
    whyElaborationNote: null,
    mcqAttempted: 0,
    mcqCorrect: 0,
    mcqWrong: 0,
    mcqNetScore: null,
    writtenMicroOutlineDone: false,
    block3Done: false,
    day6MatrixRebuiltFromMemory: false,
    day6Timed20mWrittenDone: false,
    day7LeechesRepairedCount: 0,
    day7MiniTest15Net: null,
    mvd10mFsrsDone: false,
    mvd2mOralArticleReciteDone: false,
  };
}

function dailyRowToDto(
  row: typeof bcsConstitutionDailyLogs.$inferSelect
): ConstitutionDailyLogDTO {
  return {
    logDate: row.logDate,
    sessionMode: normalizeSessionMode(row.sessionMode),
    activeUnitNumber: Math.min(150, Math.max(1, row.activeUnitNumber || 1)),
    reviewsCompleted: row.reviewsCompleted,
    newCardsLearned: row.newCardsLearned,
    srsDurationSecs: row.srsDurationSecs,
    block1Done: row.block1Done,
    decodedArticleKeys: row.decodedArticleKeys ?? [],
    twoColumnFoldPassed: row.twoColumnFoldPassed,
    shadhuTermsChecked: row.shadhuTermsChecked,
    redPenVerified: row.redPenVerified,
    handwrittenMarginLineDone: row.handwrittenMarginLineDone,
    block2Done: row.block2Done,
    whyElaborationNote: row.whyElaborationNote ?? null,
    mcqAttempted: row.mcqAttempted,
    mcqCorrect: row.mcqCorrect,
    mcqWrong: row.mcqWrong,
    mcqNetScore: row.mcqNetScore ?? null,
    writtenMicroOutlineDone: row.writtenMicroOutlineDone,
    block3Done: row.block3Done,
    day6MatrixRebuiltFromMemory: row.day6MatrixRebuiltFromMemory,
    day6Timed20mWrittenDone: row.day6Timed20mWrittenDone,
    day7LeechesRepairedCount: row.day7LeechesRepairedCount,
    day7MiniTest15Net: row.day7MiniTest15Net ?? null,
    mvd10mFsrsDone: row.mvd10mFsrsDone,
    mvd2mOralArticleReciteDone: row.mvd2mOralArticleReciteDone,
  };
}

function cardRowToDto(
  row: typeof bcsConstitutionCards.$inferSelect,
  retrievability: number
): ConstitutionCardDTO {
  return {
    id: row.id,
    seedCode: row.seedCode ?? null,
    unitNumber: row.unitNumber,
    articleKey: row.articleKey,
    partNumber: row.partNumber ?? null,
    tier: row.tier,
    cardTag: row.cardTag,
    direction: row.direction,
    frontPromptBn: row.frontPromptBn,
    frontPromptEn: row.frontPromptEn,
    backAnswerBn: row.backAnswerBn,
    backAnswerEn: row.backAnswerEn,
    elaborationWhyHook: row.elaborationWhyHook ?? null,
    trapContrastNote: row.trapContrastNote ?? null,
    personalMemoryCue: row.personalMemoryCue ?? null,
    unlocked: row.unlocked,
    unlockedLogDate: row.unlockedLogDate ?? null,
    isHistoricalPre2027: row.isHistoricalPre2027,
    supersededByCardId: row.supersededByCardId ?? null,
    livingLawBadge: row.livingLawBadge ?? null,
    state: row.state as ConstitutionCardDTO["state"],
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
    retrievability,
  };
}

function addDaysIso(isoDate: string, offset: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return dt.toISOString().slice(0, 10);
}

export async function loadBcsConstitutionWorkspaceData(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): Promise<ConstitutionWorkspacePayload> {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

  const preset = await ensureUserConstitutionPreset(userId);
  await ensureConstitutionSeedCards(userId, preset.id);

  const [cardRows, unitRows, allDailyRows, writtenRows, allRevlogs] =
    await Promise.all([
      db
        .select()
        .from(bcsConstitutionCards)
        .where(eq(bcsConstitutionCards.userId, userId))
        .orderBy(asc(bcsConstitutionCards.unitNumber)),
      db
        .select()
        .from(bcsConstitutionUnitProgress)
        .where(eq(bcsConstitutionUnitProgress.userId, userId)),
      db
        .select()
        .from(bcsConstitutionDailyLogs)
        .where(eq(bcsConstitutionDailyLogs.userId, userId))
        .orderBy(desc(bcsConstitutionDailyLogs.logDate)),
      db
        .select()
        .from(bcsConstitutionWrittenLogs)
        .where(eq(bcsConstitutionWrittenLogs.userId, userId))
        .orderBy(
          desc(bcsConstitutionWrittenLogs.logDate),
          desc(bcsConstitutionWrittenLogs.createdAt)
        ),
      db
        .select({
          id: bcsConstitutionRevlogs.id,
          cardId: bcsConstitutionRevlogs.cardId,
          logDate: bcsConstitutionRevlogs.logDate,
          rating: bcsConstitutionRevlogs.rating,
          elapsedDays: bcsConstitutionRevlogs.elapsedDays,
        })
        .from(bcsConstitutionRevlogs)
        .where(eq(bcsConstitutionRevlogs.userId, userId))
        .orderBy(asc(bcsConstitutionRevlogs.reviewedAt)),
    ]);

  const unitProgressMap: Record<number, ConstitutionUnitProgressDTO> = {};
  const decodedArticlesSet = new Set<string>();
  let unitsDecodedCount = 0;

  for (const u of unitRows) {
    if (u.cardsUnlocked || u.readParallelDone) {
      unitsDecodedCount += 1;
      for (const k of u.articleKeys ?? []) decodedArticlesSet.add(k);
    }
    unitProgressMap[u.unitNumber] = {
      unitNumber: u.unitNumber,
      readParallelDone: u.readParallelDone,
      foldBnToEnDone: u.foldBnToEnDone,
      foldEnToBnDone: u.foldEnToBnDone,
      redPenLivingLawChecked: u.redPenLivingLawChecked,
      marginSummaryHandwritten: u.marginSummaryHandwritten,
      cardsUnlocked: u.cardsUnlocked,
      masteryConfidence: u.masteryConfidence,
      personalKhataNote: u.personalKhataNote ?? null,
      completedLogDate: u.completedLogDate ?? null,
    };
  }

  let recommendedUnitNumber = 1;
  for (let u = 1; u <= 150; u++) {
    if (!unitProgressMap[u]?.cardsUnlocked) {
      recommendedUnitNumber = u;
      break;
    }
    if (u === 150) recommendedUnitNumber = 150;
  }

  const campaign = computeConstitutionCampaignState(
    preset.campaignStartDate,
    todayLogical,
    unitsDecodedCount
  );

  const todayDailyRow = allDailyRows.find((r) => r.logDate === todayLogical);
  const dailyLog = todayDailyRow
    ? dailyRowToDto(todayDailyRow)
    : emptyDailyLog(
        todayLogical,
        campaign.recommendedMode,
        recommendedUnitNumber
      );

  const activeUnitSpec = getUnitSpec(dailyLog.activeUnitNumber);
  const activeUnitArticles = getArticlesForUnit(dailyLog.activeUnitNumber);
  const unlockedUnitNumbers = unitRows
    .filter((u) => u.cardsUnlocked || u.readParallelDone)
    .map((u) => u.unitNumber);
  const dailyMcqs = buildDailyStudyMcqs({
    activeUnitNumber: dailyLog.activeUnitNumber,
    unlockedUnitNumbers,
    sessionMode: dailyLog.sessionMode,
  });
  const articleIndex = getAllArticleIndexItems();
  const articleMetaByKey = new Map(
    articleIndex.map((a) => [a.articleKey, a] as const)
  );

  const activeUnlockedCards = cardRows.filter(
    (c) => c.unlocked && !c.suspended && !c.isHistoricalPre2027
  );

  const dueHistogram = new Map<number, number>();
  for (const c of activeUnlockedCards) {
    if (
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

  const scheduler = toConstitutionScheduler(
    preset,
    timezone,
    rolloverHour,
    createDeterministicLoadBalancer(dueHistogram, todayStudyDay)
  );

  let matureCardsCount = 0;
  let recallSum = 0;
  let recallCount = 0;
  const leechCards: ConstitutionCardDTO[] = [];
  const activeCardsSample: ConstitutionCardDTO[] = [];

  const learningDueNow: Array<{
    row: typeof bcsConstitutionCards.$inferSelect;
    card: Card;
  }> = [];
  const learningAhead: Array<{
    row: typeof bcsConstitutionCards.$inferSelect;
    card: Card;
  }> = [];
  const reviewDue: Array<{
    row: typeof bcsConstitutionCards.$inferSelect;
    card: Card;
    r: number;
  }> = [];
  const newCardsPool: Array<{
    row: typeof bcsConstitutionCards.$inferSelect;
    card: Card;
  }> = [];

  for (const row of activeUnlockedCards) {
    const fsrsCard = constCardRowToFsrsCard(row);
    const r =
      row.state !== CardState.New && row.stability !== null
        ? scheduler.getCardRetrievability(fsrsCard, now)
        : 0;

    if ((row.stability ?? 0) >= 21) matureCardsCount += 1;
    if (row.state !== CardState.New && row.stability !== null) {
      recallSum += r;
      recallCount += 1;
    }

    const dto = cardRowToDto(row, r);
    if (row.needsLeechRepair) {
      leechCards.push(dto);
    }
    if (activeCardsSample.length < 80) {
      activeCardsSample.push(dto);
    }

    const notBuried =
      row.buriedUntilStudyDay === null ||
      row.buriedUntilStudyDay <= todayStudyDay;

    if (
      row.state === CardState.Learning ||
      row.state === CardState.Relearning
    ) {
      if (row.dueAt.getTime() <= now.getTime()) {
        learningDueNow.push({ row, card: fsrsCard });
      } else if (
        row.dueAt.getTime() <=
        now.getTime() + LEARN_AHEAD_SECS * 1000
      ) {
        learningAhead.push({ row, card: fsrsCard });
      }
      continue;
    }

    if (row.state === CardState.Review) {
      if (
        notBuried &&
        ((row.dueStudyDay !== null && row.dueStudyDay <= todayStudyDay) ||
          (row.dueStudyDay === null && row.dueAt.getTime() <= now.getTime()))
      ) {
        reviewDue.push({ row, card: fsrsCard, r });
      }
      continue;
    }

    if (row.state === CardState.New && notBuried) {
      newCardsPool.push({ row, card: fsrsCard });
    }
  }

  learningDueNow.sort((a, b) => a.row.dueAt.getTime() - b.row.dueAt.getTime());
  learningAhead.sort((a, b) => a.row.dueAt.getTime() - b.row.dueAt.getTime());

  if (preset.backlogRecoveryMode) {
    reviewDue.sort((a, b) => b.r - a.r);
  } else {
    reviewDue.sort((a, b) => a.r - b.r);
  }

  const totalOverdueReviews = reviewDue.length;
  const effectiveReviews = preset.backlogRecoveryMode
    ? reviewDue.slice(
        0,
        Math.max(0, CONSTITUTION_BACKLOG_REVIEW_CAP - dailyLog.reviewsCompleted)
      )
    : reviewDue;

  const dailyNewCapEffective = resolveConstitutionDailyNewCap({
    dailyNewCardsCap: preset.dailyNewCardsCap,
    hardDeckCeiling: preset.hardDeckCeiling,
    backlogRecoveryMode: preset.backlogRecoveryMode,
    sessionMode: dailyLog.sessionMode,
    campaignMonth: campaign.campaignMonth,
    totalUnlockedActiveCards: activeUnlockedCards.length,
    newCardsLearnedToday: dailyLog.newCardsLearned,
  });

  // One new card per articleKey per day (article sibling burying)
  const seenNewArticles = new Set<string>();
  const pickedNew: Array<{
    row: typeof bcsConstitutionCards.$inferSelect;
    card: Card;
  }> = [];
  newCardsPool.sort(
    (a, b) =>
      a.row.unitNumber - b.row.unitNumber ||
      a.row.cardTag.localeCompare(b.row.cardTag)
  );
  for (const item of newCardsPool) {
    if (pickedNew.length >= dailyNewCapEffective) break;
    if (seenNewArticles.has(item.row.articleKey)) continue;
    seenNewArticles.add(item.row.articleKey);
    pickedNew.push(item);
  }

  const orderedRaw: Array<{
    row: typeof bcsConstitutionCards.$inferSelect;
    card: Card;
    r: number;
  }> = [
    ...learningDueNow.map((x) => ({ ...x, r: 1 })),
    ...effectiveReviews,
    ...pickedNew.map((x) => ({ ...x, r: 0 })),
  ];

  const usingLearnAhead =
    orderedRaw.length === 0 && learningAhead.length > 0;
  if (usingLearnAhead) {
    orderedRaw.push(...learningAhead.map((x) => ({ ...x, r: 1 })));
  }

  const queue: ConstitutionQueueItemDTO[] = orderedRaw.map((item) => {
    const meta = articleMetaByKey.get(item.row.articleKey);
    return {
      card: cardRowToDto(item.row, item.r),
      previews: buildPreviews(scheduler, item.card, now),
      articleTitleEn: meta?.marginalTitleEn ?? item.row.articleKey,
      articleTitleBn: meta?.marginalTitleBn ?? item.row.articleKey,
      livingLawStatus: (meta?.livingLawStatus ?? "ACTIVE_INTACT") as LivingLawStatus,
    };
  });

  const writtenLogs: ConstitutionWrittenLogDTO[] = writtenRows.map((w) => ({
    id: w.id,
    logDate: w.logDate,
    entryKind: w.entryKind,
    languageUsed: w.languageUsed,
    promptTitle: w.promptTitle,
    clusterTheme: w.clusterTheme,
    citedArticles: w.citedArticles ?? [],
    citedCasesOrAmendments: w.citedCasesOrAmendments ?? [],
    scorePromptAlignment4: w.scorePromptAlignment4,
    scoreBlueInkCitations4: w.scoreBlueInkCitations4,
    scoreCaseAndLivingLaw4: w.scoreCaseAndLivingLaw4,
    scoreTableDiagramNeutral4: w.scoreTableDiagramNeutral4,
    scorePacing23Min4: w.scorePacing23Min4,
    totalScoreOutOf20: w.totalScoreOutOf20 ?? null,
    preliMcqTotal: w.preliMcqTotal ?? null,
    preliMcqCorrect: w.preliMcqCorrect ?? null,
    preliMcqWrong: w.preliMcqWrong ?? null,
    preliNetScore: w.preliNetScore ?? null,
    durationMins: w.durationMins ?? null,
    notesOrOutline: w.notesOrOutline ?? null,
  }));

  const iracScores = writtenLogs
    .map((w) => w.totalScoreOutOf20)
    .filter((v): v is number => v !== null && v > 0);
  const latestPreli = writtenLogs.find(
    (w) => w.preliNetScore !== null && w.preliMcqTotal && w.preliMcqTotal > 0
  );

  let tierADecodedCount = 0;
  for (const k of TIER_A_ARTICLE_KEYS) {
    if (decodedArticlesSet.has(k)) tierADecodedCount += 1;
  }

  const totalReviewsAllTime = allDailyRows.reduce(
    (acc, r) => acc + r.reviewsCompleted,
    0
  );

  let todayForecastDueCount = 0;
  for (const c of activeUnlockedCards) {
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

  const forecast14Days = Array.from({ length: 14 }, (_, offset) => {
    const label =
      offset === 0 ? "Today" : addDaysIso(todayLogical, offset).slice(5, 10);
    return {
      dayOffset: offset,
      label,
      dueCount:
        offset === 0
          ? todayForecastDueCount
          : dueHistogram.get(todayStudyDay + offset) ?? 0,
    };
  });

  const trueRetention = computeTrueRetentionFromRevlogs(allRevlogs);
  const canUndoToday = allRevlogs.some((r) => r.logDate === todayLogical);

  const stats: ConstitutionStatsDTO = {
    totalSeededCards: cardRows.length,
    unlockedCardsCount: activeUnlockedCards.length,
    matureCardsCount,
    averagePredictedRecall:
      recallCount > 0 ? Math.round((recallSum / recallCount) * 1000) / 10 : 0,
    trueRetentionPct: trueRetention.trueRetentionPct,
    trueRetentionSampleSize: trueRetention.totalCount,
    activeLeechesCount: leechCards.length,
    historicalSupersededCount: cardRows.filter((c) => c.isHistoricalPre2027)
      .length,
    unitsDecodedCount,
    totalUnits: 150,
    tierAArticlesTotal: TIER_A_ARTICLE_KEYS.size,
    tierADecodedCount,
    totalReviewsAllTime,
    writtenEssaysCompleted: writtenLogs.filter(
      (w) => w.entryKind !== "preli_timed_mock"
    ).length,
    averageIracScore20:
      iracScores.length > 0
        ? Math.round(
            (iracScores.reduce((a, b) => a + b, 0) / iracScores.length) * 10
          ) / 10
        : null,
    latestPreliNetPct:
      latestPreli && latestPreli.preliMcqTotal
        ? Math.round(
            ((latestPreli.preliNetScore ?? 0) / latestPreli.preliMcqTotal) * 1000
          ) / 10
        : null,
    queueCounts: {
      learningDue: usingLearnAhead
        ? learningAhead.length
        : learningDueNow.length,
      reviewDue: effectiveReviews.length,
      newAvailable: pickedNew.length,
      totalOverdueReviews,
      dailyNewCapEffective,
    },
    forecast14Days,
  };

  return {
    todayLogical,
    todayStudyDay,
    campaign,
    preset: {
      id: preset.id,
      name: preset.name,
      desiredRetention: preset.desiredRetention,
      maximumInterval: preset.maximumInterval,
      learningStepsSecs: preset.learningStepsSecs ?? [60, 600],
      relearningStepsSecs: preset.relearningStepsSecs ?? [600],
      leechThreshold: preset.leechThreshold,
      dailyNewCardsCap: preset.dailyNewCardsCap,
      hardDeckCeiling: preset.hardDeckCeiling,
      enableFuzz: preset.enableFuzz,
      campaignStartDate: preset.campaignStartDate,
      backlogRecoveryMode: preset.backlogRecoveryMode,
      weights: preset.weights ?? [...FSRS6_DEFAULT_PARAMETERS],
      lastOptimizedAt: preset.lastOptimizedAt
        ? preset.lastOptimizedAt.toISOString()
        : null,
      optimizedRevlogCount: preset.optimizedRevlogCount,
    },
    dailyLog,
    recommendedUnitNumber,
    activeUnitSpec,
    activeUnitArticles,
    dailyMcqs,
    queue,
    leechCards,
    activeCardsSample,
    unitProgressMap,
    writtenLogs,
    articleIndex,
    stats,
    canUndoToday,
  };
}

export async function loadBcsConstitutionHubSummaryLegacy(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
) {
  const data = await loadBcsConstitutionWorkspaceData(
    userId,
    timezone,
    rolloverHour
  );
  const log = data.dailyLog;
  const blocksTotal = log.sessionMode === "mvd_12m" ? 2 : 3;
  const blocksDone =
    log.sessionMode === "mvd_12m"
      ? (log.mvd10mFsrsDone ? 1 : 0) + (log.mvd2mOralArticleReciteDone ? 1 : 0)
      : (log.block1Done ? 1 : 0) +
        (log.block2Done ? 1 : 0) +
        (log.block3Done ? 1 : 0);

  return {
    todayLogical: data.todayLogical,
    campaign: data.campaign,
    sessionMode: log.sessionMode,
    blocksDone,
    blocksTotal,
    dueCardsCount: data.queue.length,
    unitsDecodedCount: data.stats.unitsDecodedCount,
    totalUnits: 150,
    activeUnitNumber: data.dailyLog.activeUnitNumber,
    activeUnitTitle: data.activeUnitSpec.titleEn,
    averagePredictedRecall: data.stats.averagePredictedRecall,
    activeLeechesCount: data.stats.activeLeechesCount,
    unlockedCardsCount: data.stats.unlockedCardsCount,
  };
}

export async function loadRecentDecodedConstitutionVivaTopics(userId: string) {
  const rows = await db
    .select({
      unitNumber: bcsConstitutionUnitProgress.unitNumber,
      completedLogDate: bcsConstitutionUnitProgress.completedLogDate,
    })
    .from(bcsConstitutionUnitProgress)
    .where(
      and(
        eq(bcsConstitutionUnitProgress.userId, userId),
        eq(bcsConstitutionUnitProgress.cardsUnlocked, true)
      )
    )
    .orderBy(desc(bcsConstitutionUnitProgress.updatedAt))
    .limit(3);

  if (rows.length === 0) {
    const u1 = getUnitSpec(2);
    return [
      {
        unitNumber: u1.unitNumber,
        titleEn: u1.titleEn,
        articleKeys: u1.articleKeys,
        summaryEn: u1.beginnerBriefEn,
      },
    ];
  }

  return rows.map((r) => {
    const spec = getUnitSpec(r.unitNumber);
    return {
      unitNumber: spec.unitNumber,
      titleEn: spec.titleEn,
      articleKeys: spec.articleKeys,
      summaryEn: spec.beginnerBriefEn,
    };
  });
}

export async function getConstitutionCardDueHistogram(
  userId: string,
  minStudyDay: number
): Promise<Map<number, number>> {
  const rows = await db
    .select({ dueStudyDay: bcsConstitutionCards.dueStudyDay })
    .from(bcsConstitutionCards)
    .where(
      and(
        eq(bcsConstitutionCards.userId, userId),
        eq(bcsConstitutionCards.unlocked, true),
        eq(bcsConstitutionCards.suspended, false),
        eq(bcsConstitutionCards.isHistoricalPre2027, false),
        eq(bcsConstitutionCards.state, CardState.Review)
      )
    );

  const hist = new Map<number, number>();
  for (const r of rows) {
    if (r.dueStudyDay !== null && r.dueStudyDay >= minStudyDay) {
      hist.set(r.dueStudyDay, (hist.get(r.dueStudyDay) ?? 0) + 1);
    }
  }
  return hist;
}


/**
 * Lean hub summary: column-only queries (no bare-act text, revlogs, or written logs).
 * Returns the exact same shape/values as the full workspace-derived summary.
 */
export async function loadBcsConstitutionHubSummary(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
) {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

  const preset = await ensureUserConstitutionPreset(userId);
  await ensureConstitutionSeedCards(userId, preset.id);

  const [todayRows, unitRows, cardRows] = await Promise.all([
    db
      .select({
        sessionMode: bcsConstitutionDailyLogs.sessionMode,
        activeUnitNumber: bcsConstitutionDailyLogs.activeUnitNumber,
        reviewsCompleted: bcsConstitutionDailyLogs.reviewsCompleted,
        newCardsLearned: bcsConstitutionDailyLogs.newCardsLearned,
        block1Done: bcsConstitutionDailyLogs.block1Done,
        block2Done: bcsConstitutionDailyLogs.block2Done,
        block3Done: bcsConstitutionDailyLogs.block3Done,
        mvd10mFsrsDone: bcsConstitutionDailyLogs.mvd10mFsrsDone,
        mvd2mOralArticleReciteDone:
          bcsConstitutionDailyLogs.mvd2mOralArticleReciteDone,
      })
      .from(bcsConstitutionDailyLogs)
      .where(
        and(
          eq(bcsConstitutionDailyLogs.userId, userId),
          eq(bcsConstitutionDailyLogs.logDate, todayLogical)
        )
      )
      .limit(1),
    db
      .select({
        unitNumber: bcsConstitutionUnitProgress.unitNumber,
        cardsUnlocked: bcsConstitutionUnitProgress.cardsUnlocked,
        readParallelDone: bcsConstitutionUnitProgress.readParallelDone,
      })
      .from(bcsConstitutionUnitProgress)
      .where(eq(bcsConstitutionUnitProgress.userId, userId)),
    db
      .select({
        id: bcsConstitutionCards.id,
        unitNumber: bcsConstitutionCards.unitNumber,
        articleKey: bcsConstitutionCards.articleKey,
        cardTag: bcsConstitutionCards.cardTag,
        state: bcsConstitutionCards.state,
        step: bcsConstitutionCards.step,
        stability: bcsConstitutionCards.stability,
        difficulty: bcsConstitutionCards.difficulty,
        dueAt: bcsConstitutionCards.dueAt,
        dueStudyDay: bcsConstitutionCards.dueStudyDay,
        buriedUntilStudyDay: bcsConstitutionCards.buriedUntilStudyDay,
        lastReviewAt: bcsConstitutionCards.lastReviewAt,
        scheduledDays: bcsConstitutionCards.scheduledDays,
        reps: bcsConstitutionCards.reps,
        lapses: bcsConstitutionCards.lapses,
        leeched: bcsConstitutionCards.leeched,
        needsLeechRepair: bcsConstitutionCards.needsLeechRepair,
        unlocked: bcsConstitutionCards.unlocked,
        suspended: bcsConstitutionCards.suspended,
        isHistoricalPre2027: bcsConstitutionCards.isHistoricalPre2027,
      })
      .from(bcsConstitutionCards)
      .where(eq(bcsConstitutionCards.userId, userId)),
  ]);

  const unlockedSet = new Set<number>();
  let unitsDecodedCount = 0;
  for (const u of unitRows) {
    if (u.cardsUnlocked || u.readParallelDone) unitsDecodedCount += 1;
    if (u.cardsUnlocked) unlockedSet.add(u.unitNumber);
  }

  let recommendedUnitNumber = 1;
  for (let u = 1; u <= 150; u++) {
    if (!unlockedSet.has(u)) {
      recommendedUnitNumber = u;
      break;
    }
    if (u === 150) recommendedUnitNumber = 150;
  }

  const campaign = computeConstitutionCampaignState(
    preset.campaignStartDate,
    todayLogical,
    unitsDecodedCount
  );

  const todayRow = todayRows[0];
  const sessionMode = todayRow
    ? normalizeSessionMode(todayRow.sessionMode)
    : campaign.recommendedMode;
  const activeUnitNumber = todayRow?.activeUnitNumber ?? recommendedUnitNumber;
  const activeUnitSpec = getUnitSpec(activeUnitNumber);
  const reviewsCompleted = todayRow?.reviewsCompleted ?? 0;
  const newCardsLearned = todayRow?.newCardsLearned ?? 0;

  const scheduler = toConstitutionScheduler(preset, timezone, rolloverHour);
  const activeUnlockedCards = cardRows.filter(
    (c) => c.unlocked && !c.suspended && !c.isHistoricalPre2027
  );

  let recallSum = 0;
  let recallCount = 0;
  let activeLeechesCount = 0;
  let learningDueNowCount = 0;
  let learningAheadCount = 0;
  let reviewDueCount = 0;
  const newCardsPool: typeof activeUnlockedCards = [];

  for (const row of activeUnlockedCards) {
    const fsrsCard: Card = {
      id: row.id,
      state: row.state as Card["state"],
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

    if (row.state !== CardState.New && row.stability !== null) {
      recallSum += scheduler.getCardRetrievability(fsrsCard, now);
      recallCount += 1;
    }
    if (row.needsLeechRepair) activeLeechesCount += 1;

    const notBuried =
      row.buriedUntilStudyDay === null ||
      row.buriedUntilStudyDay <= todayStudyDay;

    if (
      row.state === CardState.Learning ||
      row.state === CardState.Relearning
    ) {
      if (row.dueAt.getTime() <= now.getTime()) {
        learningDueNowCount += 1;
      } else if (
        row.dueAt.getTime() <=
        now.getTime() + LEARN_AHEAD_SECS * 1000
      ) {
        learningAheadCount += 1;
      }
      continue;
    }

    if (row.state === CardState.Review) {
      if (
        notBuried &&
        ((row.dueStudyDay !== null && row.dueStudyDay <= todayStudyDay) ||
          (row.dueStudyDay === null && row.dueAt.getTime() <= now.getTime()))
      ) {
        reviewDueCount += 1;
      }
      continue;
    }

    if (row.state === CardState.New && notBuried) {
      newCardsPool.push(row);
    }
  }

  const effectiveReviewsCount = preset.backlogRecoveryMode
    ? Math.min(
        reviewDueCount,
        Math.max(0, CONSTITUTION_BACKLOG_REVIEW_CAP - reviewsCompleted)
      )
    : reviewDueCount;

  const dailyNewCapEffective = resolveConstitutionDailyNewCap({
    dailyNewCardsCap: preset.dailyNewCardsCap,
    hardDeckCeiling: preset.hardDeckCeiling,
    backlogRecoveryMode: preset.backlogRecoveryMode,
    sessionMode,
    campaignMonth: campaign.campaignMonth,
    totalUnlockedActiveCards: activeUnlockedCards.length,
    newCardsLearnedToday: newCardsLearned,
  });

  let pickedNewCount = 0;
  if (dailyNewCapEffective > 0 && newCardsPool.length > 0) {
    newCardsPool.sort(
      (a, b) =>
        a.unitNumber - b.unitNumber || a.cardTag.localeCompare(b.cardTag)
    );
    const seenNewArticles = new Set<string>();
    for (const item of newCardsPool) {
      if (pickedNewCount >= dailyNewCapEffective) break;
      if (seenNewArticles.has(item.articleKey)) continue;
      seenNewArticles.add(item.articleKey);
      pickedNewCount += 1;
    }
  }

  const baseQueueCount =
    learningDueNowCount + effectiveReviewsCount + pickedNewCount;
  const dueCardsCount =
    baseQueueCount === 0 && learningAheadCount > 0
      ? learningAheadCount
      : baseQueueCount;

  const blocksTotal = sessionMode === "mvd_12m" ? 2 : 3;
  const blocksDone = todayRow
    ? sessionMode === "mvd_12m"
      ? (todayRow.mvd10mFsrsDone ? 1 : 0) +
        (todayRow.mvd2mOralArticleReciteDone ? 1 : 0)
      : (todayRow.block1Done ? 1 : 0) +
        (todayRow.block2Done ? 1 : 0) +
        (todayRow.block3Done ? 1 : 0)
    : 0;

  return {
    todayLogical,
    campaign,
    sessionMode,
    blocksDone,
    blocksTotal,
    dueCardsCount,
    unitsDecodedCount,
    totalUnits: 150,
    activeUnitNumber,
    activeUnitTitle: activeUnitSpec.titleEn,
    averagePredictedRecall:
      recallCount > 0 ? Math.round((recallSum / recallCount) * 1000) / 10 : 0,
    activeLeechesCount,
    unlockedCardsCount: activeUnlockedCards.length,
  };
}
