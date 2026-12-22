import { and, asc, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  userSettings,
  writingBackTranslations,
  writingCollocationCards,
  writingDailySessions,
  writingDataBankItems,
  writingDrafts,
  writingErrorLogs,
} from "@/db/schema";
import { computeRetrievability } from "@/lib/exams/fsrs";
import { addDaysIso } from "@/lib/syllabus/scoring";
import { isWritingFreeAiConfigured } from "./gemini-writing";
import {
  STARTER_COLLOCATION_CARDS,
  STARTER_DATA_BANK_ITEMS,
} from "./starter-deck";
import {
  normalizeWritingSettings,
  type BackTranslationMode,
  type BackTranslationStatus,
  type DayTemplateKey,
  type DwcfErrorCode,
  type WritingBackTranslationDTO,
  type WritingCollocationCardDTO,
  type WritingDailySessionDTO,
  type WritingDataBankItemDTO,
  type WritingDraftDTO,
  type WritingErrorLogDTO,
  type WritingGenre,
  type WritingSubjectCode,
  type WritingTier,
  type WritingWorkspacePayload,
} from "./types";

export async function ensureStarterWritingData(userId: string): Promise<void> {
  const [existingCols, existingDb] = await Promise.all([
    db
      .select({ cardKey: writingCollocationCards.cardKey })
      .from(writingCollocationCards)
      .where(
        and(
          eq(writingCollocationCards.userId, userId),
          eq(writingCollocationCards.sourceType, "bcs_starter")
        )
      ),
    db
      .select({ itemKey: writingDataBankItems.itemKey })
      .from(writingDataBankItems)
      .where(eq(writingDataBankItems.userId, userId)),
  ]);

  const colKeys = new Set(existingCols.map((c) => c.cardKey));
  const missingCols = STARTER_COLLOCATION_CARDS.filter(
    (c) => !colKeys.has(c.cardKey)
  );
  if (missingCols.length > 0) {
    await db
      .insert(writingCollocationCards)
      .values(
        missingCols.map((c) => ({
          userId,
          cardKey: c.cardKey,
          sourceType: "bcs_starter",
          domain: c.domain,
          divergenceTrap: c.divergenceTrap,
          banglaCue: c.banglaCue,
          englishTarget: c.englishTarget,
          literalTrap: c.literalTrap,
          contextSentence: c.contextSentence,
          examTag: c.examTag,
        }))
      )
      .onConflictDoNothing();
  }

  const dbKeys = new Set(existingDb.map((d) => d.itemKey));
  const missingDb = STARTER_DATA_BANK_ITEMS.filter(
    (d) => !dbKeys.has(d.itemKey)
  );
  if (missingDb.length > 0) {
    await db
      .insert(writingDataBankItems)
      .values(
        missingDb.map((d) => ({
          userId,
          itemKey: d.itemKey,
          domain: d.domain,
          headline: d.headline,
          verifiedFacts: d.verifiedFacts,
          sourceCitation: d.sourceCitation,
          bcsApplication: d.bcsApplication,
          vintageLabel: d.vintageLabel,
        }))
      )
      .onConflictDoNothing();
  }
}

function isSessionActive(s: WritingDailySessionDTO): boolean {
  return (
    s.isFloorMode ||
    s.block1InputDone ||
    s.block2TranslationDone ||
    s.block3WritingDone ||
    s.block4AuditDone
  );
}

/**
 * Lally et al. (2010) Forgiving Streak ("Never Miss Twice"):
 * Allows 1 missed day without resetting the streak, resetting only on 2 consecutive missed days.
 */
function computeWritingForgivingStreak(
  sessions: WritingDailySessionDTO[],
  todayLogical: string
): number {
  const activeDates = new Set(
    sessions.filter(isSessionActive).map((s) => s.logDate)
  );
  if (activeDates.size === 0) return 0;

  let streak = 0;
  let consecutiveMisses = 0;
  let cursor = todayLogical;

  for (let i = 0; i < 120; i++) {
    if (activeDates.has(cursor)) {
      streak += 1;
      consecutiveMisses = 0;
    } else if (i === 0) {
      // Today hasn't been logged yet; don't penalize before day ends
      consecutiveMisses = 0;
    } else {
      consecutiveMisses += 1;
      if (consecutiveMisses >= 2) break;
    }
    cursor = addDaysIso(cursor, -1);
  }
  return streak;
}

export async function loadWritingWorkspace(
  userId: string,
  todayLogical: string
): Promise<WritingWorkspacePayload> {
  await ensureStarterWritingData(userId);
  const ninetyDaysAgo = addDaysIso(todayLogical, -90);
  const sevenDaysAgo = addDaysIso(todayLogical, -7);
  const twentyOneDaysAgo = addDaysIso(todayLogical, -21);

  const [
    settingsRows,
    sessionRows,
    btRows,
    draftRows,
    errorRows,
    colRows,
    dataBankRows,
  ] = await Promise.all([
    db
      .select({ writingSettings: userSettings.writingSettings })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1),
    db
      .select()
      .from(writingDailySessions)
      .where(
        and(
          eq(writingDailySessions.userId, userId),
          gte(writingDailySessions.logDate, ninetyDaysAgo)
        )
      )
      .orderBy(desc(writingDailySessions.logDate)),
    db
      .select()
      .from(writingBackTranslations)
      .where(eq(writingBackTranslations.userId, userId))
      .orderBy(desc(writingBackTranslations.updatedAt))
      .limit(25),
    db
      .select()
      .from(writingDrafts)
      .where(eq(writingDrafts.userId, userId))
      .orderBy(desc(writingDrafts.updatedAt))
      .limit(25),
    db
      .select()
      .from(writingErrorLogs)
      .where(eq(writingErrorLogs.userId, userId))
      .orderBy(desc(writingErrorLogs.createdAt))
      .limit(100),
    db
      .select()
      .from(writingCollocationCards)
      .where(eq(writingCollocationCards.userId, userId))
      .orderBy(asc(writingCollocationCards.createdAt)),
    db
      .select()
      .from(writingDataBankItems)
      .where(eq(writingDataBankItems.userId, userId))
      .orderBy(asc(writingDataBankItems.createdAt)),
  ]);

  const settings = normalizeWritingSettings(settingsRows[0]?.writingSettings);

  const recentSessions: WritingDailySessionDTO[] = sessionRows.map((s) => ({
    id: s.id,
    logDate: s.logDate,
    tier: (s.tier || "tier_a_60") as WritingTier,
    isFloorMode: s.isFloorMode,
    dayTemplate: (s.dayTemplate || "monday") as DayTemplateKey,
    block1InputDone: s.block1InputDone,
    block2TranslationDone: s.block2TranslationDone,
    block3WritingDone: s.block3WritingDone,
    block4AuditDone: s.block4AuditDone,
    editorialSource: s.editorialSource ?? null,
    sentenceFrame: s.sentenceFrame ?? null,
    wordsTranslated: s.wordsTranslated,
    wordsDrafted: s.wordsDrafted,
    notes: s.notes ?? null,
    updatedAt: s.updatedAt.toISOString(),
  }));

  const todaySession =
    recentSessions.find((s) => s.logDate === todayLogical) ?? null;

  const habitDaysCompleted = recentSessions.filter(isSessionActive).length;
  const forgivingStreak = computeWritingForgivingStreak(
    recentSessions,
    todayLogical
  );

  const backTranslations: WritingBackTranslationDTO[] = btRows.map((b) => ({
    id: b.id,
    logDate: b.logDate,
    mode: (b.mode || "back_translation") as BackTranslationMode,
    register: b.register,
    title: b.title,
    sourceEnglish: b.sourceEnglish,
    banglaDraft: b.banglaDraft,
    backTranslatedEnglish: b.backTranslatedEnglish,
    status: (b.status || "stage1_read") as BackTranslationStatus,
    auditNotes: b.auditNotes ?? null,
    wordCount: b.wordCount,
    promitoWarnings: Array.isArray(b.promitoWarningsJson)
      ? b.promitoWarningsJson
      : [],
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  }));

  const pendingBlindCount = backTranslations.filter(
    (b) => b.status === "stage3_waiting"
  ).length;

  const drafts: WritingDraftDTO[] = draftRows.map((d) => ({
    id: d.id,
    logDate: d.logDate,
    genre: (d.genre || "focus_250") as WritingGenre,
    subjectCode: (d.subjectCode || "003") as WritingSubjectCode,
    promptTitle: d.promptTitle,
    outlineText: d.outlineText ?? null,
    pestelJson: d.pestelJson ?? null,
    draftText: d.draftText,
    revisedText: d.revisedText ?? null,
    wordCount: d.wordCount,
    durationSeconds: d.durationSeconds,
    wpm: d.wpm,
    isBaseline: d.isBaseline,
    selfAudit: d.selfAuditJson ?? null,
    aiDwcf: d.aiDwcfJson ?? null,
    modelReformulation: d.modelReformulation ?? null,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));

  const errorLogs: WritingErrorLogDTO[] = errorRows.map((e) => ({
    id: e.id,
    draftId: e.draftId ?? null,
    logDate: e.logDate,
    errorCode: (e.errorCode || "SVA") as DwcfErrorCode,
    isTreatable: e.isTreatable,
    faultySentence: e.faultySentence,
    correctedSentence: e.correctedSentence,
    ruleNote: e.ruleNote ?? null,
    reviewedDay7: e.reviewedDay7,
    reviewedDay21: e.reviewedDay21,
    createdAt: e.createdAt.toISOString(),
  }));

  const errorTallyByCode: Record<string, number> = {};
  let dueSpacedErrorsCount = 0;
  for (const err of errorLogs) {
    errorTallyByCode[err.errorCode] = (errorTallyByCode[err.errorCode] ?? 0) + 1;
    if (
      (err.logDate <= sevenDaysAgo && !err.reviewedDay7) ||
      (err.logDate <= twentyOneDaysAgo && !err.reviewedDay21)
    ) {
      dueSpacedErrorsCount += 1;
    }
  }

  const collocations: WritingCollocationCardDTO[] = colRows.map((c) => ({
    id: c.id,
    cardKey: c.cardKey,
    sourceType: c.sourceType,
    domain: c.domain,
    divergenceTrap: c.divergenceTrap ?? null,
    banglaCue: c.banglaCue,
    englishTarget: c.englishTarget,
    literalTrap: c.literalTrap ?? null,
    contextSentence: c.contextSentence,
    examTag: c.examTag ?? null,
    fsrsState: c.fsrsState,
    fsrsStability: c.fsrsStability,
    fsrsDifficulty: c.fsrsDifficulty,
    fsrsReps: c.fsrsReps,
    fsrsLapses: c.fsrsLapses,
    srIntervalDays: c.srIntervalDays,
    fsrsLastReview: c.fsrsLastReview ? c.fsrsLastReview.toISOString() : null,
    nextReviewAt: c.nextReviewAt ? c.nextReviewAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
  }));

  const nowMs = Date.now();
  const dueCollocationIds = collocations
    .filter((c) => {
      if (c.fsrsState <= 0) return true;
      if (!c.nextReviewAt) return true;
      const ms = Date.parse(c.nextReviewAt);
      return Number.isNaN(ms) || ms <= nowMs;
    })
    .sort((a, b) => {
      if (a.fsrsState === 0 && b.fsrsState > 0) return 1;
      if (b.fsrsState === 0 && a.fsrsState > 0) return -1;
      const aR = computeRetrievability(a.fsrsStability, a.fsrsLastReview, nowMs);
      const bR = computeRetrievability(b.fsrsStability, b.fsrsLastReview, nowMs);
      return aR - bR;
    })
    .map((c) => c.id);

  const dataBank: WritingDataBankItemDTO[] = dataBankRows.map((d) => ({
    id: d.id,
    itemKey: d.itemKey,
    domain: d.domain,
    headline: d.headline,
    verifiedFacts: d.verifiedFacts,
    sourceCitation: d.sourceCitation,
    bcsApplication: d.bcsApplication,
    vintageLabel: d.vintageLabel,
    lastRecalledDate: d.lastRecalledDate ?? null,
    recallCount: d.recallCount,
    createdAt: d.createdAt.toISOString(),
  }));

  return {
    todayLogical,
    settings,
    todaySession,
    recentSessions,
    habitDaysCompleted,
    forgivingStreak,
    backTranslations,
    pendingBlindCount,
    drafts,
    errorLogs,
    errorTallyByCode,
    dueSpacedErrorsCount,
    collocations,
    dueCollocationIds,
    dataBank,
    freeAiConfigured: isWritingFreeAiConfigured(),
  };
}
