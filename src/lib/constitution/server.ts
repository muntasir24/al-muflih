import { and, asc, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  constitutionCards,
  constitutionReviewLogs,
  constitutionSliceProgress,
  constitutionWrittenDrills,
  userSettings,
} from "@/db/schema";
import { computeRetrievability } from "@/lib/exams/fsrs";
import { addDaysIso } from "@/lib/syllabus/scoring";
import { selectConstitutionDripBatch } from "./auto-queue";
import { CONSTITUTION_TOPIC_SLICES } from "./blueprint-data";
import { isConstitutionFreeAiConfigured } from "./gemini-constitution";
import { STARTER_CONSTITUTION_CARDS } from "./starter-deck";
import {
  normalizeConstitutionSettings,
  type ConstitutionCardDTO,
  type ConstitutionSliceProgressDTO,
  type ConstitutionSourceType,
  type ConstitutionTemplateType,
  type ConstitutionWorkspacePayload,
  type ConstitutionWrittenDrillDTO,
} from "./types";

export async function ensureStarterConstitutionDeck(
  userId: string
): Promise<void> {
  const existing = await db
    .select({ cardKey: constitutionCards.cardKey })
    .from(constitutionCards)
    .where(
      and(
        eq(constitutionCards.userId, userId),
        eq(constitutionCards.sourceType, "bcs_starter")
      )
    );

  if (existing.length >= STARTER_CONSTITUTION_CARDS.length) {
    return;
  }

  const existingKeys = new Set(existing.map((r) => r.cardKey));
  const missing = STARTER_CONSTITUTION_CARDS.map((c, idx) => ({
    seed: c,
    queueOrder: idx + 1,
  })).filter(({ seed }) => !existingKeys.has(seed.cardKey));

  if (missing.length === 0) return;

  await db
    .insert(constitutionCards)
    .values(
      missing.map(({ seed, queueOrder }) => ({
        userId,
        cardKey: seed.cardKey,
        sourceType: "bcs_starter",
        sourcePriority: 2,
        queueOrder,
        templateType: seed.templateType,
        blockNumber: seed.blockNumber,
        partLabel: seed.partLabel,
        sliceKey: seed.sliceKey,
        tier: seed.tier,
        articleRef: seed.articleRef,
        trapClusterKey: seed.trapClusterKey,
        examTag: seed.examTag,
        frontPrompt: seed.frontPrompt,
        targetExact: seed.targetExact,
        backAnswer: seed.backAnswer,
        memoryHook: seed.memoryHook,
        judicialStatus2026: seed.judicialStatus2026,
      }))
    )
    .onConflictDoNothing();
}

export async function loadConstitutionWorkspace(
  userId: string,
  todayLogical: string
): Promise<ConstitutionWorkspacePayload> {
  await ensureStarterConstitutionDeck(userId);
  const threeDaysAgo = addDaysIso(todayLogical, -3);

  const [cardRows, sliceRows, drillRows, todayLogRows, settingsRows] =
    await Promise.all([
      db
        .select()
        .from(constitutionCards)
        .where(eq(constitutionCards.userId, userId))
        .orderBy(
          asc(constitutionCards.sourcePriority),
          asc(constitutionCards.queueOrder),
          asc(constitutionCards.createdAt)
        ),
      db
        .select()
        .from(constitutionSliceProgress)
        .where(eq(constitutionSliceProgress.userId, userId)),
      db
        .select()
        .from(constitutionWrittenDrills)
        .where(eq(constitutionWrittenDrills.userId, userId))
        .orderBy(desc(constitutionWrittenDrills.createdAt))
        .limit(20),
      db
        .select()
        .from(constitutionReviewLogs)
        .where(
          and(
            eq(constitutionReviewLogs.userId, userId),
            gte(constitutionReviewLogs.logDate, todayLogical)
          )
        ),
      db
        .select({ constitutionSettings: userSettings.constitutionSettings })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1),
    ]);

  const settings = normalizeConstitutionSettings(
    settingsRows[0]?.constitutionSettings
  );

  const cards: ConstitutionCardDTO[] = cardRows.map((r) => ({
    id: r.id,
    cardKey: r.cardKey,
    sourceType: (r.sourceType || "bcs_starter") as ConstitutionSourceType,
    sourcePriority: r.sourcePriority,
    queueOrder: r.queueOrder,
    templateType: (r.templateType ||
      "bidirectional") as ConstitutionTemplateType,
    blockNumber: (r.blockNumber === 2 ||
    r.blockNumber === 3 ||
    r.blockNumber === 4
      ? r.blockNumber
      : 1) as 1 | 2 | 3 | 4,
    partLabel: r.partLabel,
    sliceKey: r.sliceKey,
    tier: (r.tier === 2 || r.tier === 3 ? r.tier : 1) as 1 | 2 | 3,
    articleRef: r.articleRef,
    trapClusterKey: r.trapClusterKey ?? null,
    examTag: r.examTag ?? null,
    frontPrompt: r.frontPrompt,
    targetExact: r.targetExact,
    backAnswer: r.backAnswer,
    memoryHook: r.memoryHook ?? null,
    judicialStatus2026: r.judicialStatus2026 ?? null,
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
    writtenUsesCount: r.writtenUsesCount,
    lastWrittenDate: r.lastWrittenDate ?? null,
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
    (c) => c.firstLearnedDate && c.firstLearnedDate >= threeDaysAgo
  );

  const drip = selectConstitutionDripBatch({
    unlearnedCards,
    recentlyLearnedCards,
    dueCount: dueCards.length,
    settings,
    learnedTodayCount: learnedNewTodayCount,
  });

  const sliceProgress: Record<string, ConstitutionSliceProgressDTO> = {};
  for (const s of CONSTITUTION_TOPIC_SLICES) {
    sliceProgress[s.sliceKey] = {
      sliceKey: s.sliceKey,
      bareTextRead: false,
      cardsEncoded: false,
      mcqVerified: false,
      writtenBridgeDone: false,
      completedDate: null,
      notes: null,
      updatedAt: null,
    };
  }
  for (const row of sliceRows) {
    sliceProgress[row.sliceKey] = {
      sliceKey: row.sliceKey,
      bareTextRead: row.bareTextRead,
      cardsEncoded: row.cardsEncoded,
      mcqVerified: row.mcqVerified,
      writtenBridgeDone: row.writtenBridgeDone,
      completedDate: row.completedDate ?? null,
      notes: row.notes ?? null,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  const slicesCompletedCount = Object.values(sliceProgress).filter(
    (sp) =>
      sp.bareTextRead &&
      sp.cardsEncoded &&
      sp.mcqVerified &&
      sp.writtenBridgeDone
  ).length;

  const writtenDrills: ConstitutionWrittenDrillDTO[] = drillRows.map((d) => ({
    id: d.id,
    drillDate: d.drillDate,
    themeKey: d.themeKey,
    promptText: d.promptText,
    targetArticles: Array.isArray(d.targetArticles) ? d.targetArticles : [],
    detectedCitations: Array.isArray(d.detectedCitations)
      ? d.detectedCitations
      : [],
    userText: d.userText,
    aiFeedback: d.aiFeedbackJson ?? null,
    createdAt: d.createdAt.toISOString(),
  }));

  const blueInkCitationsCount = writtenDrills.reduce(
    (sum, d) => sum + d.detectedCitations.length,
    0
  );

  return {
    todayLogical,
    settings,
    cards,
    sliceProgress,
    writtenDrills,
    dueCardIds: dueCards.map((c) => c.id),
    dailyDripCardIds: drip.pickedIds,
    effectiveDailyCap: drip.effectiveDailyCap,
    governorThrottled: drip.governorThrottled,
    learnedNewTodayCount,
    reviewedTodayCount,
    slicesCompletedCount,
    matureCardsCount: cards.filter((c) => c.fsrsStability >= 7).length,
    blueInkCitationsCount,
    leechCount: cards.filter((c) => c.fsrsLapses >= 3).length,
    freeAiConfigured: isConstitutionFreeAiConfigured(),
  };
}
