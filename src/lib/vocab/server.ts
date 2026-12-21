import { and, asc, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  userSettings,
  vocabCards,
  vocabOutputDrills,
  vocabReviewLogs,
  vocabRoots,
} from "@/db/schema";
import { computeRetrievability } from "@/lib/exams/fsrs";
import { addDaysIso } from "@/lib/syllabus/scoring";
import { selectDailyDripBatch } from "./auto-queue";
import { isVocabFreeAiConfigured } from "./gemini-vocab";
import { STARTER_VOCAB_CARDS, STARTER_VOCAB_ROOTS } from "./starter-deck";
import {
  normalizeVocabSettings,
  normalizeVocabTerm,
  type VocabCardDTO,
  type VocabCategory,
  type VocabOutputDrillDTO,
  type VocabRootDTO,
  type VocabSourceType,
  type VocabWorkspacePayload,
} from "./types";

export async function ensureStarterVocabDeck(userId: string): Promise<void> {
  const [existingCards, existingRoot] = await Promise.all([
    db
      .select({ termNormalized: vocabCards.termNormalized })
      .from(vocabCards)
      .where(
        and(
          eq(vocabCards.userId, userId),
          eq(vocabCards.sourceType, "bcs_starter")
        )
      ),
    db
      .select({ id: vocabRoots.id })
      .from(vocabRoots)
      .where(eq(vocabRoots.userId, userId))
      .limit(1),
  ]);

  if (existingCards.length < STARTER_VOCAB_CARDS.length) {
    const existingSet = new Set(existingCards.map((c) => c.termNormalized));
    const missing = STARTER_VOCAB_CARDS.map((c, idx) => ({
      card: c,
      queueOrder: idx + 1,
    })).filter(({ card }) => !existingSet.has(normalizeVocabTerm(card.term)));

    if (missing.length > 0) {
      await db
        .insert(vocabCards)
        .values(
          missing.map(({ card: c, queueOrder }) => ({
            userId,
            term: c.term,
            termNormalized: normalizeVocabTerm(c.term),
            sourceType: "bcs_starter",
            sourcePriority: 2,
            queueOrder,
            enrichmentStatus: "ready",
            category: c.category,
            partOfSpeech: c.partOfSpeech,
            tier: c.tier,
            themeCluster: c.themeCluster,
            examTag: c.examTag,
            contextSentence: c.contextSentence,
            clozeSentence: c.clozeSentence,
            meaningBn: c.meaningBn,
            nuanceEn: c.nuanceEn,
            collocationsJson: c.collocations,
            morphologyNote: c.morphologyNote,
            rootKey: c.rootKey,
            synonymGroupKey: c.synonymGroupKey,
            contrastJson: c.contrast,
          }))
        )
        .onConflictDoNothing();
    }
  }

  if (existingRoot.length === 0) {
    await db
      .insert(vocabRoots)
      .values(
        STARTER_VOCAB_ROOTS.map((r, idx) => ({
          userId,
          rootKey: r.rootKey,
          origin: r.origin,
          meaning: r.meaning,
          affixNote: r.affixNote,
          derivativesJson: r.derivatives,
          sortOrder: idx + 1,
        }))
      )
      .onConflictDoNothing();
  }
}

export async function loadVocabWorkspace(
  userId: string,
  todayLogical: string
): Promise<VocabWorkspacePayload> {
  await ensureStarterVocabDeck(userId);
  const sevenDaysAgo = addDaysIso(todayLogical, -7);

  const [cardRows, rootRows, drillRows, todayLogRows, settingsRows] =
    await Promise.all([
      db
        .select()
        .from(vocabCards)
        .where(eq(vocabCards.userId, userId))
        .orderBy(
          asc(vocabCards.sourcePriority),
          asc(vocabCards.queueOrder),
          asc(vocabCards.createdAt)
        ),
      db
        .select()
        .from(vocabRoots)
        .where(eq(vocabRoots.userId, userId))
        .orderBy(asc(vocabRoots.sortOrder)),
      db
        .select()
        .from(vocabOutputDrills)
        .where(eq(vocabOutputDrills.userId, userId))
        .orderBy(desc(vocabOutputDrills.createdAt))
        .limit(20),
      db
        .select()
        .from(vocabReviewLogs)
        .where(
          and(
            eq(vocabReviewLogs.userId, userId),
            gte(vocabReviewLogs.logDate, todayLogical)
          )
        ),
      db
        .select({ vocabSettings: userSettings.vocabSettings })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1),
    ]);

  const settings = normalizeVocabSettings(settingsRows[0]?.vocabSettings);

  const cards: VocabCardDTO[] = cardRows.map((r) => ({
    id: r.id,
    term: r.term,
    termNormalized: r.termNormalized,
    sourceType: (r.sourceType || "bcs_starter") as VocabSourceType,
    sourcePriority: r.sourcePriority,
    queueOrder: r.queueOrder,
    enrichmentStatus:
      r.enrichmentStatus === "pending_ai" ? "pending_ai" : "ready",
    category: (r.category || "word") as VocabCategory,
    partOfSpeech: r.partOfSpeech,
    tier: r.tier,
    themeCluster: r.themeCluster,
    examTag: r.examTag ?? null,
    contextSentence: r.contextSentence,
    clozeSentence: r.clozeSentence,
    meaningBn: r.meaningBn,
    nuanceEn: r.nuanceEn,
    collocations: Array.isArray(r.collocationsJson) ? r.collocationsJson : [],
    morphologyNote: r.morphologyNote ?? null,
    rootKey: r.rootKey ?? null,
    synonymGroupKey: r.synonymGroupKey ?? null,
    contrast: r.contrastJson ?? null,
    leechHookMd: r.leechHookMd ?? null,
    fsrsState: r.fsrsState,
    fsrsStability: r.fsrsStability,
    fsrsDifficulty: r.fsrsDifficulty,
    fsrsReps: r.fsrsReps,
    fsrsLapses: r.fsrsLapses,
    srIntervalDays: r.srIntervalDays,
    fsrsLastReview: r.fsrsLastReview ? r.fsrsLastReview.toISOString() : null,
    nextReviewAt: r.nextReviewAt ? r.nextReviewAt.toISOString() : null,
    firstLearnedDate: r.firstLearnedDate ?? null,
    lastPreSleepDate: r.lastPreSleepDate ?? null,
    productiveUsesCount: r.productiveUsesCount,
    lastProducedDate: r.lastProducedDate ?? null,
    createdAt: r.createdAt.toISOString(),
  }));

  const nowMs = Date.now();
  const dueCards = cards
    .filter((c) => {
      if (c.fsrsState <= 0) return false;
      if (!c.nextReviewAt) return true;
      const dueMs = Date.parse(c.nextReviewAt);
      return Number.isNaN(dueMs) || dueMs <= nowMs;
    })
    .sort((a, b) => {
      const aR = computeRetrievability(a.fsrsStability, a.fsrsLastReview, nowMs);
      const bR = computeRetrievability(b.fsrsStability, b.fsrsLastReview, nowMs);
      return aR - bR;
    });

  const learnedNewTodayCount = todayLogRows.filter(
    (l) => l.wasNewCard && l.reviewKind === "fsrs"
  ).length;
  const reviewedTodayCount = todayLogRows.filter(
    (l) => l.reviewKind === "fsrs"
  ).length;

  const unlearnedCards = cards.filter((c) => c.fsrsState === 0);
  const recentlyLearnedCards = cards.filter(
    (c) => c.firstLearnedDate && c.firstLearnedDate >= sevenDaysAgo
  );

  const drip = selectDailyDripBatch({
    unlearnedCards,
    recentlyLearnedCards,
    dueCount: dueCards.length,
    settings,
    learnedTodayCount: learnedNewTodayCount,
  });

  const preSleepCardIds = cards
    .filter(
      (c) =>
        (c.firstLearnedDate === todayLogical ||
          (c.fsrsLapses > 0 && c.fsrsLastReview?.slice(0, 10) === todayLogical)) &&
        c.lastPreSleepDate !== todayLogical
    )
    .map((c) => c.id);

  const roots: VocabRootDTO[] = rootRows.map((r) => ({
    id: r.id,
    rootKey: r.rootKey,
    origin: r.origin,
    meaning: r.meaning,
    affixNote: r.affixNote ?? null,
    derivatives: Array.isArray(r.derivativesJson) ? r.derivativesJson : [],
    isMastered: r.isMastered,
    masteredDate: r.masteredDate ?? null,
    sortOrder: r.sortOrder,
  }));

  const outputDrills: VocabOutputDrillDTO[] = drillRows.map((d) => ({
    id: d.id,
    drillDate: d.drillDate,
    drillType: d.drillType,
    promptText: d.promptText,
    targetCardIds: Array.isArray(d.targetCardIds) ? d.targetCardIds : [],
    usedCardIds: Array.isArray(d.usedCardIds) ? d.usedCardIds : [],
    userText: d.userText,
    aiFeedback: d.aiFeedbackJson ?? null,
    createdAt: d.createdAt.toISOString(),
  }));

  return {
    todayLogical,
    settings,
    cards,
    roots,
    outputDrills,
    dueCardIds: dueCards.map((c) => c.id),
    dailyDripCardIds: drip.pickedIds,
    preSleepCardIds,
    effectiveDailyCap: drip.effectiveDailyCap,
    governorThrottled: drip.governorThrottled,
    learnedNewTodayCount,
    reviewedTodayCount,
    queuedUploadsCount: unlearnedCards.filter((c) => c.sourcePriority === 1)
      .length,
    pendingAiCount: cards.filter((c) => c.enrichmentStatus === "pending_ai")
      .length,
    matureCardsCount: cards.filter((c) => c.fsrsStability >= 7).length,
    activeWeaponsCount: cards.filter((c) => c.productiveUsesCount >= 2).length,
    leechCount: cards.filter((c) => c.fsrsLapses >= 3).length,
    freeAiConfigured: isVocabFreeAiConfigured(),
  };
}
