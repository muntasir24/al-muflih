import { cache } from "react";
import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  bcsVocabCards,
  bcsVocabDailyLogs,
  bcsVocabNotes,
  bcsVocabPresets,
  bcsVocabRevlogs,
} from "@/db/schema";
import { getLogicalDateString } from "@/lib/utils";
import {
  AnkiFSRS6Scheduler,
  CardState,
  computeTrueRetentionFromRevlogs,
  formatIntervalHuman,
  FSRS6_DEFAULT_PARAMETERS,
  getStudyDayNumber,
  Rating,
  type Card,
  type CardStateValue,
  type RatingValue,
} from "./fsrs6";
import { buildCardPrompts, computeCampaignPhase } from "./pedagogy";
import type {
  ButtonPreviewDTO,
  DailyVocabLogDTO,
  SentenceTargetNoteDTO,
  StudyQueueItemDTO,
  VocabNoteDTO,
  VocabStatsDTO,
  VocabWorkspacePayload,
} from "./types";

const LEARN_AHEAD_SECS = 1200; // Anki default 20-min learn-ahead
const BACKLOG_RECOVERY_REVIEW_CAP = 110;

export function createDeterministicLoadBalancer(
  dueHistogram: ReadonlyMap<number, number>,
  todayStudyDay: number
): (
  minDays: number,
  maxDays: number,
  reviewDate: Date,
  preferredDay?: number
) => number {
  return (minDays, maxDays, _reviewDate, preferredDay) => {
    const target =
      preferredDay !== undefined
        ? Math.min(Math.max(preferredDay, minDays), maxDays)
        : Math.round((minDays + maxDays) / 2);
    let bestDay = target;
    let bestCount = dueHistogram.get(todayStudyDay + target) ?? 0;

    for (let d = minDays; d <= maxDays; d++) {
      const cnt = dueHistogram.get(todayStudyDay + d) ?? 0;
      if (
        cnt < bestCount ||
        (cnt === bestCount &&
          Math.abs(d - target) < Math.abs(bestDay - target))
      ) {
        bestCount = cnt;
        bestDay = d;
      }
    }
    return bestDay;
  };
}

export function toScheduler(
  preset: typeof bcsVocabPresets.$inferSelect,
  timezone: string,
  rolloverHour: number,
  loadBalancer?: (
    minDays: number,
    maxDays: number,
    reviewDate: Date,
    preferredDay?: number
  ) => number
): AnkiFSRS6Scheduler {
  return new AnkiFSRS6Scheduler({
    parameters: preset.weights ?? [...FSRS6_DEFAULT_PARAMETERS],
    desiredRetention: preset.desiredRetention ?? 0.87,
    maximumInterval: preset.maximumInterval ?? 36500,
    learningStepsSecs: preset.learningStepsSecs ?? [60, 600],
    relearningStepsSecs: preset.relearningStepsSecs ?? [600],
    enableFuzz: preset.enableFuzz ?? true,
    timezone,
    rolloverHour,
    loadBalancer,
  });
}

export function cardRowToFsrsCard(row: typeof bcsVocabCards.$inferSelect): Card {
  return {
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
}

export const ensureUserVocabPreset = cache(async function ensureUserVocabPreset(
  userId: string
): Promise<typeof bcsVocabPresets.$inferSelect> {
  const existing = await db
    .select()
    .from(bcsVocabPresets)
    .where(eq(bcsVocabPresets.userId, userId))
    .limit(1);

  if (existing[0]) return existing[0];

  const inserted = await db
    .insert(bcsVocabPresets)
    .values({
      userId,
      name: "53rd_BCS_English",
      fsrsVersion: "fsrs-6",
      weights: [...FSRS6_DEFAULT_PARAMETERS],
      desiredRetention: 0.87,
      maximumInterval: 36500,
      learningStepsSecs: [60, 600],
      relearningStepsSecs: [600],
      enableFuzz: true,
      campaignStartDate: "2027-01-01",
      backlogRecoveryMode: false,
    })
    .onConflictDoNothing()
    .returning();

  if (inserted[0]) return inserted[0];

  const retry = await db
    .select()
    .from(bcsVocabPresets)
    .where(eq(bcsVocabPresets.userId, userId))
    .limit(1);

  return retry[0];
});

function emptyDailyLog(logDate: string): DailyVocabLogDTO {
  const [y, m, d] = logDate.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const isFriOrSat = dow === 5 || dow === 6;
  return {
    logDate,
    neverMissZeroMode: false,
    isWeekendSwap: isFriOrSat,
    reviewsCompleted: 0,
    newCardsLearned: 0,
    newNotesAdded: 0,
    srsDurationSecs: 0,
    mfiDone: false,
    mfiMinutes: 0,
    mfiSource: null,
    estimatedWordsRead: 0,
    mfoSentences: [],
    shadowingDone: false,
    monologue321Done: false,
    monologueTopic: null,
    spottedSlipsNote: null,
    weekendWrittenDrillDone: false,
    weekendDrillType: null,
    weekendDrillText: null,
    weekendVivaDone: false,
  };
}

function dailyRowToDto(
  row: typeof bcsVocabDailyLogs.$inferSelect
): DailyVocabLogDTO {
  return {
    logDate: row.logDate,
    neverMissZeroMode: row.neverMissZeroMode,
    isWeekendSwap: row.isWeekendSwap,
    reviewsCompleted: row.reviewsCompleted,
    newCardsLearned: row.newCardsLearned,
    newNotesAdded: row.newNotesAdded,
    srsDurationSecs: row.srsDurationSecs,
    mfiDone: row.mfiDone,
    mfiMinutes: row.mfiMinutes,
    mfiSource: row.mfiSource ?? null,
    estimatedWordsRead: row.estimatedWordsRead,
    mfoSentences: row.mfoSentences ?? [],
    shadowingDone: row.shadowingDone,
    monologue321Done: row.monologue321Done,
    monologueTopic: row.monologueTopic ?? null,
    spottedSlipsNote: row.spottedSlipsNote ?? null,
    weekendWrittenDrillDone: row.weekendWrittenDrillDone,
    weekendDrillType: row.weekendDrillType ?? null,
    weekendDrillText: row.weekendDrillText ?? null,
    weekendVivaDone: row.weekendVivaDone,
  };
}

function buildPreviews(
  scheduler: AnkiFSRS6Scheduler,
  card: Card,
  now: Date
): Record<RatingValue, ButtonPreviewDTO> {
  const outcomes = scheduler.preview(card, now);
  const makeBtn = (rating: RatingValue, label: string): ButtonPreviewDTO => {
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
    [Rating.Again]: makeBtn(Rating.Again, "Again"),
    [Rating.Hard]: makeBtn(Rating.Hard, "Hard"),
    [Rating.Good]: makeBtn(Rating.Good, "Good"),
    [Rating.Easy]: makeBtn(Rating.Easy, "Easy"),
  };
}

function addDaysIso(isoDate: string, offset: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return dt.toISOString().slice(0, 10);
}

export async function loadBcsVocabWorkspaceData(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
): Promise<VocabWorkspacePayload> {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

  const preset = await ensureUserVocabPreset(userId);
  const campaign = computeCampaignPhase(preset.campaignStartDate, todayLogical);

  const [noteRows, cardRows, allDailyRows, allRevlogs] = await Promise.all([
    db
      .select()
      .from(bcsVocabNotes)
      .where(eq(bcsVocabNotes.userId, userId))
      .orderBy(desc(bcsVocabNotes.createdAt)),
    db
      .select()
      .from(bcsVocabCards)
      .where(eq(bcsVocabCards.userId, userId)),
    db
      .select()
      .from(bcsVocabDailyLogs)
      .where(eq(bcsVocabDailyLogs.userId, userId)),
    db
      .select({
        id: bcsVocabRevlogs.id,
        cardId: bcsVocabRevlogs.cardId,
        logDate: bcsVocabRevlogs.logDate,
        rating: bcsVocabRevlogs.rating,
        elapsedDays: bcsVocabRevlogs.elapsedDays,
      })
      .from(bcsVocabRevlogs)
      .where(eq(bcsVocabRevlogs.userId, userId))
      .orderBy(bcsVocabRevlogs.reviewedAt),
  ]);

  const activeCards = cardRows.filter((c) => !c.suspended);
  const dueHistogram = new Map<number, number>();
  for (const c of activeCards) {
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

  const scheduler = toScheduler(
    preset,
    timezone,
    rolloverHour,
    createDeterministicLoadBalancer(dueHistogram, todayStudyDay)
  );
  const todayDailyRow = allDailyRows.find((r) => r.logDate === todayLogical);
  const dailyLog = todayDailyRow
    ? dailyRowToDto(todayDailyRow)
    : emptyDailyLog(todayLogical);

  const noteById = new Map<string, typeof bcsVocabNotes.$inferSelect>();
  for (const n of noteRows) noteById.set(n.id, n);

  const cardsByNoteId = new Map<
    string,
    Array<typeof bcsVocabCards.$inferSelect>
  >();
  for (const c of activeCards) {
    const arr = cardsByNoteId.get(c.noteId) ?? [];
    arr.push(c);
    cardsByNoteId.set(c.noteId, arr);
  }

  // Build Note DTOs with live FSRS stats
  let leechCount = 0;
  let matureCardsCount = 0;
  let recallSum = 0;
  let recallCount = 0;

  for (const c of activeCards) {
    if (c.needsLeechSurgery || c.leeched) leechCount += 1;
    if ((c.stability ?? 0) >= 21) matureCardsCount += 1;

    if (c.state !== CardState.New && c.stability !== null) {
      const fsrsCard = cardRowToFsrsCard(c);
      recallSum += scheduler.getCardRetrievability(fsrsCard, now);
      recallCount += 1;
    }
  }

  const notes: VocabNoteDTO[] = noteRows.map((n) => {
    const nCards = cardsByNoteId.get(n.id) ?? [];
    const stabilities = nCards
      .map((c) => c.stability)
      .filter((s): s is number => s !== null);
    const minStability =
      stabilities.length > 0 ? Math.min(...stabilities) : null;
    const maxLapses =
      nCards.length > 0 ? Math.max(...nCards.map((c) => c.lapses)) : 0;
    const needsLeechSurgery = nCards.some((c) => c.needsLeechSurgery);

    const retrievabilities = nCards
      .filter((c) => c.state !== CardState.New && c.stability !== null)
      .map((c) => scheduler.getCardRetrievability(cardRowToFsrsCard(c), now));
    const avgRetrievability =
      retrievabilities.length > 0
        ? retrievabilities.reduce((a, b) => a + b, 0) / retrievabilities.length
        : null;

    return {
      id: n.id,
      headword: n.headword,
      tier: n.tier,
      receptiveMode: n.receptiveMode,
      corpusTier: n.corpusTier,
      partOfSpeech: n.partOfSpeech,
      isUncountable: n.isUncountable,
      banglaMeaning: n.banglaMeaning,
      englishMeaning: n.englishMeaning ?? null,
      contextSentence: n.contextSentence,
      collocations: n.collocations ?? [],
      collocationPromptBn: n.collocationPromptBn ?? null,
      wordFamily: n.wordFamily ?? {},
      mentalSceneBd: n.mentalSceneBd ?? null,
      khataNote: n.khataNote ?? null,
      anchorSynonym: n.anchorSynonym ?? null,
      anchorAntonym: n.anchorAntonym ?? null,
      tags: n.tags ?? [],
      createdLogDate: n.createdLogDate,
      minStability,
      maxLapses,
      needsLeechSurgery,
      avgRetrievability,
      cardCount: nCards.length,
    };
  });

  // Gather FSRS-6 Study Queue
  const learningDueNow: Array<{
    row: typeof bcsVocabCards.$inferSelect;
    card: Card;
  }> = [];
  const learningAhead: Array<{
    row: typeof bcsVocabCards.$inferSelect;
    card: Card;
  }> = [];
  const reviewDue: Array<{
    row: typeof bcsVocabCards.$inferSelect;
    card: Card;
    r: number;
  }> = [];
  const newCardsPool: Array<{
    row: typeof bcsVocabCards.$inferSelect;
    card: Card;
  }> = [];

  for (const row of activeCards) {
    const fsrsCard = cardRowToFsrsCard(row);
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
        reviewDue.push({
          row,
          card: fsrsCard,
          r: scheduler.getCardRetrievability(fsrsCard, now),
        });
      }
      continue;
    }

    if (row.state === CardState.New && notBuried) {
      newCardsPool.push({ row, card: fsrsCard });
    }
  }

  learningDueNow.sort((a, b) => a.row.dueAt.getTime() - b.row.dueAt.getTime());
  learningAhead.sort((a, b) => a.row.dueAt.getTime() - b.row.dueAt.getTime());

  // Normal: Ascending Retrievability (most urgent first).
  // Backlog Recovery: Descending Retrievability (freshest first, capped at 110/day).
  if (preset.backlogRecoveryMode) {
    reviewDue.sort((a, b) => b.r - a.r);
  } else {
    reviewDue.sort((a, b) => a.r - b.r);
  }

  const totalOverdueReviews = reviewDue.length;
  const effectiveReviews = preset.backlogRecoveryMode
    ? reviewDue.slice(
        0,
        Math.max(0, BACKLOG_RECOVERY_REVIEW_CAP - dailyLog.reviewsCompleted)
      )
    : reviewDue;

  const phaseNewCap =
    preset.backlogRecoveryMode ||
    dailyLog.neverMissZeroMode ||
    noteRows.length >= 2100 ||
    activeCards.length >= 3060
      ? 0
      : campaign.phase.dailyNewCards;
  const remainingNewAllowance = Math.max(
    0,
    phaseNewCap - dailyLog.newCardsLearned
  );

  // One card per note per day (only Card 1 enters if sibling isn't buried yet)
  const seenNewNotes = new Set<string>();
  const pickedNew: Array<{
    row: typeof bcsVocabCards.$inferSelect;
    card: Card;
  }> = [];
  newCardsPool.sort(
    (a, b) =>
      a.row.createdAt.getTime() - b.row.createdAt.getTime() ||
      a.row.cardKind.localeCompare(b.row.cardKind)
  );
  for (const item of newCardsPool) {
    if (pickedNew.length >= remainingNewAllowance) break;
    if (seenNewNotes.has(item.row.noteId)) continue;
    seenNewNotes.add(item.row.noteId);
    pickedNew.push(item);
  }

  const orderedRaw: Array<{
    row: typeof bcsVocabCards.$inferSelect;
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

  const queue: StudyQueueItemDTO[] = [];
  for (const item of orderedRaw) {
    const noteRow = noteById.get(item.row.noteId);
    if (!noteRow) continue;
    const prompts = buildCardPrompts({
      headword: noteRow.headword,
      receptiveMode: noteRow.receptiveMode,
      banglaMeaning: noteRow.banglaMeaning,
      contextSentence: noteRow.contextSentence,
      collocations: noteRow.collocations ?? [],
      collocationPromptBn: noteRow.collocationPromptBn ?? null,
    });

    queue.push({
      cardId: item.row.id,
      noteId: noteRow.id,
      cardKind: item.row.cardKind,
      state: item.card.state,
      step: item.card.step,
      stability: item.card.stability,
      difficulty: item.card.difficulty,
      reps: item.card.reps,
      lapses: item.card.lapses,
      leeched: item.card.leeched,
      needsLeechSurgery: item.row.needsLeechSurgery,
      retrievability: item.r,
      note: {
        headword: noteRow.headword,
        tier: noteRow.tier,
        receptiveMode: noteRow.receptiveMode,
        corpusTier: noteRow.corpusTier,
        partOfSpeech: noteRow.partOfSpeech,
        isUncountable: noteRow.isUncountable,
        banglaMeaning: noteRow.banglaMeaning,
        englishMeaning: noteRow.englishMeaning ?? null,
        contextSentence: prompts.cleanContextSentence,
        clozePromptSentence: prompts.clozePromptSentence,
        collocations: noteRow.collocations ?? [],
        collocationPromptBn: prompts.collocationPromptBn,
        wordFamily: noteRow.wordFamily ?? {},
        mentalSceneBd: noteRow.mentalSceneBd ?? null,
        khataNote: noteRow.khataNote ?? null,
        anchorSynonym: noteRow.anchorSynonym ?? null,
        anchorAntonym: noteRow.anchorAntonym ?? null,
        tags: noteRow.tags ?? [],
      },
      previews: buildPreviews(scheduler, item.card, now),
    });
  }

  // Totals across all days
  let totalReviewsAllTime = 0;
  let totalWordsRead = 0;
  let khataSessionsCompleted = 0;
  let totalSentencesWritten = 0;
  let totalWeekendDrills = 0;
  let totalSpeakingMinutes = 0;

  for (const d of allDailyRows) {
    totalReviewsAllTime += d.reviewsCompleted;
    totalWordsRead += d.estimatedWordsRead;
    if (d.mfiDone) khataSessionsCompleted += 1;
    totalSentencesWritten += (d.mfoSentences ?? []).filter(
      (s) => s.draftSentence?.trim().length > 0
    ).length;
    if (d.weekendWrittenDrillDone) totalWeekendDrills += 1;
    if (d.shadowingDone) totalSpeakingMinutes += 5;
    if (d.monologue321Done) totalSpeakingMinutes += 7;
    if (d.weekendVivaDone) totalSpeakingMinutes += 15;
  }

  const synAntUnlockedCount = notes.filter(
    (n) => n.minStability !== null && n.minStability >= 14
  ).length;

  const todayNotes = noteRows.filter((n) => n.createdLogDate === todayLogical);
  const todayAddedActive = todayNotes.filter((n) => n.tier === "active").length;
  const todayAddedReceptive = todayNotes.filter(
    (n) => n.tier === "receptive"
  ).length;
  const todayAddedCards = todayAddedActive * 2 + todayAddedReceptive;

  let todayForecastDueCount = 0;
  for (const c of activeCards) {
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

  const toSentenceTarget = (n: VocabNoteDTO): SentenceTargetNoteDTO => ({
    id: n.id,
    headword: n.headword,
    tier: n.tier,
    banglaMeaning: n.banglaMeaning,
    collocations: n.collocations,
    anchorSynonym: n.anchorSynonym,
    anchorAntonym: n.anchorAntonym,
    createdLogDate: n.createdLogDate,
    minStability: n.minStability,
  });

  const todayUploadedNotes: SentenceTargetNoteDTO[] = notes
    .filter((n) => n.createdLogDate === todayLogical)
    .sort((a, b) => {
      if (a.tier !== b.tier) return a.tier === "active" ? -1 : 1;
      return 0;
    })
    .map(toSentenceTarget);

  const todayActiveNotes: SentenceTargetNoteDTO[] = notes
    .filter((n) => n.tier === "active")
    .slice(0, 12)
    .map(toSentenceTarget);

  const stats: VocabStatsDTO = {
    totalNotes: noteRows.length,
    activeNotesCount: noteRows.filter((n) => n.tier === "active").length,
    receptiveNotesCount: noteRows.filter((n) => n.tier === "receptive").length,
    totalCards: activeCards.length,
    matureCardsCount,
    leechCount,
    averagePredictedRecall:
      recallCount > 0 ? Math.round((recallSum / recallCount) * 1000) / 10 : 0,
    trueRetentionPct: trueRetention.trueRetentionPct,
    trueRetentionSampleSize: trueRetention.totalCount,
    totalReviewsAllTime,
    totalWordsRead,
    khataSessionsCompleted,
    synAntUnlockedCount,
    totalSentencesWritten,
    totalWeekendDrills,
    totalSpeakingMinutes,
    forecast14Days,
    todayAddedActive,
    todayAddedReceptive,
    todayAddedCards,
    queueCounts: {
      learningDue: usingLearnAhead
        ? learningAhead.length
        : learningDueNow.length,
      reviewDue: effectiveReviews.length,
      newAvailable: pickedNew.length,
      totalOverdueReviews,
    },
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
    queue,
    canUndoToday,
    notes,
    todayUploadedNotes,
    todayActiveNotes,
    stats,
  };
}

/**
 * Lightweight summary loader for `/dashboard` and `/bcs` hub without loading all card rows.
 */
export async function loadBcsHubSummary(
  userId: string,
  timezone = "Asia/Dhaka",
  rolloverHour = 4
) {
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

  const [preset, noteRows, cardRows, dailyRows] = await Promise.all([
    ensureUserVocabPreset(userId),
    db
      .select({
        id: bcsVocabNotes.id,
        tier: bcsVocabNotes.tier,
        createdLogDate: bcsVocabNotes.createdLogDate,
      })
      .from(bcsVocabNotes)
      .where(eq(bcsVocabNotes.userId, userId)),
    db
      .select({
        id: bcsVocabCards.id,
        noteId: bcsVocabCards.noteId,
        cardKind: bcsVocabCards.cardKind,
        state: bcsVocabCards.state,
        step: bcsVocabCards.step,
        stability: bcsVocabCards.stability,
        difficulty: bcsVocabCards.difficulty,
        dueAt: bcsVocabCards.dueAt,
        dueStudyDay: bcsVocabCards.dueStudyDay,
        buriedUntilStudyDay: bcsVocabCards.buriedUntilStudyDay,
        lastReviewAt: bcsVocabCards.lastReviewAt,
        scheduledDays: bcsVocabCards.scheduledDays,
        reps: bcsVocabCards.reps,
        lapses: bcsVocabCards.lapses,
        leeched: bcsVocabCards.leeched,
        suspended: bcsVocabCards.suspended,
        createdAt: bcsVocabCards.createdAt,
      })
      .from(bcsVocabCards)
      .where(eq(bcsVocabCards.userId, userId)),
    db
      .select({
        logDate: bcsVocabDailyLogs.logDate,
        neverMissZeroMode: bcsVocabDailyLogs.neverMissZeroMode,
        reviewsCompleted: bcsVocabDailyLogs.reviewsCompleted,
        newCardsLearned: bcsVocabDailyLogs.newCardsLearned,
        mfiDone: bcsVocabDailyLogs.mfiDone,
        estimatedWordsRead: bcsVocabDailyLogs.estimatedWordsRead,
        mfoSentences: bcsVocabDailyLogs.mfoSentences,
        weekendWrittenDrillDone: bcsVocabDailyLogs.weekendWrittenDrillDone,
      })
      .from(bcsVocabDailyLogs)
      .where(eq(bcsVocabDailyLogs.userId, userId)),
  ]);

  const campaign = computeCampaignPhase(preset.campaignStartDate, todayLogical);
  const todayRow = dailyRows.find((r) => r.logDate === todayLogical);
  const dailyLog = todayRow
    ? {
        neverMissZeroMode: todayRow.neverMissZeroMode,
        reviewsCompleted: todayRow.reviewsCompleted,
        newCardsLearned: todayRow.newCardsLearned,
        mfiDone: todayRow.mfiDone,
        mfoSentences: todayRow.mfoSentences ?? [],
        weekendWrittenDrillDone: todayRow.weekendWrittenDrillDone,
      }
    : {
        neverMissZeroMode: false,
        reviewsCompleted: 0,
        newCardsLearned: 0,
        mfiDone: false,
        mfoSentences: [],
        weekendWrittenDrillDone: false,
      };

  const scheduler = toScheduler(preset, timezone, rolloverHour);
  const activeCards = cardRows.filter((c) => !c.suspended);
  const noteIdSet = new Set(noteRows.map((n) => n.id));

  let matureCardsCount = 0;
  let recallSum = 0;
  let recallCount = 0;

  let learningDueNowCount = 0;
  let learningAheadCount = 0;
  let reviewDueCount = 0;
  const newCardsPool: typeof activeCards = [];

  for (const row of activeCards) {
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

    if ((row.stability ?? 0) >= 21) matureCardsCount += 1;
    if (row.state !== CardState.New && row.stability !== null) {
      recallSum += scheduler.getCardRetrievability(fsrsCard, now);
      recallCount += 1;
    }

    if (!noteIdSet.has(row.noteId)) continue;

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
        Math.max(0, BACKLOG_RECOVERY_REVIEW_CAP - dailyLog.reviewsCompleted)
      )
    : reviewDueCount;

  const phaseNewCap =
    preset.backlogRecoveryMode ||
    dailyLog.neverMissZeroMode ||
    noteRows.length >= 2100 ||
    activeCards.length >= 3060
      ? 0
      : campaign.phase.dailyNewCards;
  const remainingNewAllowance = Math.max(
    0,
    phaseNewCap - dailyLog.newCardsLearned
  );

  let pickedNewCount = 0;
  if (remainingNewAllowance > 0 && newCardsPool.length > 0) {
    newCardsPool.sort(
      (a, b) =>
        a.createdAt.getTime() - b.createdAt.getTime() ||
        a.cardKind.localeCompare(b.cardKind)
    );
    const seenNewNotes = new Set<string>();
    for (const item of newCardsPool) {
      if (pickedNewCount >= remainingNewAllowance) break;
      if (seenNewNotes.has(item.noteId)) continue;
      seenNewNotes.add(item.noteId);
      pickedNewCount += 1;
    }
  }

  const baseQueueCount =
    learningDueNowCount + effectiveReviewsCount + pickedNewCount;
  const dueCardsCount =
    baseQueueCount === 0 && learningAheadCount > 0
      ? learningAheadCount
      : baseQueueCount;

  let totalWordsRead = 0;
  let totalSentencesWritten = 0;
  for (const d of dailyRows) {
    totalWordsRead += d.estimatedWordsRead;
    totalSentencesWritten += (d.mfoSentences ?? []).filter(
      (s) => s.draftSentence?.trim().length > 0
    ).length;
  }

  const todayAddedWords = noteRows.filter(
    (n) => n.createdLogDate === todayLogical
  ).length;

  const strandsTotal = dailyLog.neverMissZeroMode ? 1 : 3;
  const strandsDone = dailyLog.neverMissZeroMode
    ? dueCardsCount === 0 &&
      (dailyLog.reviewsCompleted > 0 || activeCards.length > 0)
      ? 1
      : 0
    : (dueCardsCount === 0 &&
      (dailyLog.reviewsCompleted > 0 || activeCards.length > 0)
        ? 1
        : 0) +
      (dailyLog.mfiDone ? 1 : 0) +
      (dailyLog.mfoSentences.filter((s) => s.draftSentence.trim().length > 0)
        .length >= 1 || dailyLog.weekendWrittenDrillDone
        ? 1
        : 0);

  return {
    todayLogical,
    campaign,
    neverMissZeroMode: dailyLog.neverMissZeroMode,
    dueCardsCount,
    totalNotes: noteRows.length,
    todayAddedWords,
    dailyWordTarget: campaign.phase.dailyNewWords,
    strandsDone,
    strandsTotal,
    matureCardsCount,
    reviewsCompletedToday: dailyLog.reviewsCompleted,
    totalWordsRead,
    totalSentencesWritten,
    averagePredictedRecall:
      recallCount > 0 ? Math.round((recallSum / recallCount) * 1000) / 10 : 0,
  };
}

export async function getCardDueHistogram(
  userId: string,
  minStudyDay: number
): Promise<Map<number, number>> {
  const rows = await db
    .select({ dueStudyDay: bcsVocabCards.dueStudyDay })
    .from(bcsVocabCards)
    .where(
      and(
        eq(bcsVocabCards.userId, userId),
        eq(bcsVocabCards.suspended, false),
        eq(bcsVocabCards.state, CardState.Review),
        gte(bcsVocabCards.dueStudyDay, minStudyDay)
      )
    );

  const hist = new Map<number, number>();
  for (const r of rows) {
    if (r.dueStudyDay !== null) {
      hist.set(r.dueStudyDay, (hist.get(r.dueStudyDay) ?? 0) + 1);
    }
  }
  return hist;
}
