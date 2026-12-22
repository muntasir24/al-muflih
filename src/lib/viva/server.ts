import { and, asc, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  userSettings,
  vivaDailySessions,
  vivaDossierEntries,
  vivaFluencySessions,
  vivaMockBoards,
  vivaSpokenErrors,
} from "@/db/schema";
import { addDaysIso } from "@/lib/syllabus/scoring";
import { isVivaFreeAiConfigured } from "./gemini-viva";
import {
  STARTER_DOSSIER_ENTRIES,
  STARTER_SPOKEN_ERRORS,
} from "./starter-dossier";
import {
  normalizeVivaSettings,
  type VivaBoardType,
  type VivaDailySessionDTO,
  type VivaDayKey,
  type VivaDossierEntryDTO,
  type VivaDrillType,
  type VivaFluencySessionDTO,
  type VivaMockBoardDTO,
  type VivaPhaseNumber,
  type VivaSpokenErrorCategory,
  type VivaSpokenErrorDTO,
  type VivaWorkspacePayload,
} from "./types";

export async function ensureStarterVivaData(userId: string): Promise<void> {
  const [existingDossier, existingErrors] = await Promise.all([
    db
      .select({ entryKey: vivaDossierEntries.entryKey })
      .from(vivaDossierEntries)
      .where(eq(vivaDossierEntries.userId, userId)),
    db
      .select({ id: vivaSpokenErrors.id })
      .from(vivaSpokenErrors)
      .where(eq(vivaSpokenErrors.userId, userId))
      .limit(1),
  ]);

  const dossierKeys = new Set(existingDossier.map((d) => d.entryKey));
  const missingDossier = STARTER_DOSSIER_ENTRIES.filter(
    (d) => !dossierKeys.has(d.entryKey)
  );
  if (missingDossier.length > 0) {
    await db
      .insert(vivaDossierEntries)
      .values(
        missingDossier.map((d) => ({
          userId,
          entryKey: d.entryKey,
          pillar: d.pillar,
          title: d.title,
          bulletsEn: d.bulletsEn,
          bulletsBn: d.bulletsBn,
        }))
      )
      .onConflictDoNothing();
  }

  if (existingErrors.length === 0) {
    const today = new Date().toISOString().slice(0, 10);
    await db.insert(vivaSpokenErrors).values(
      STARTER_SPOKEN_ERRORS.map((e) => ({
        userId,
        logDate: today,
        category: e.category,
        slipText: e.slipText,
        targetFix: e.targetFix,
        drillPhrase: e.drillPhrase,
      }))
    );
  }
}

function isVivaSessionActive(s: VivaDailySessionDTO): boolean {
  return (
    s.isFloorMode ||
    s.phoneticsShadowingDone ||
    s.fluencyDrillDone ||
    s.boardSimDone ||
    s.cyclicSighingDone ||
    s.videoAuditDone
  );
}

function computeVivaForgivingStreak(
  sessions: VivaDailySessionDTO[],
  todayLogical: string
): number {
  const activeDates = new Set(
    sessions.filter(isVivaSessionActive).map((s) => s.logDate)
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
      consecutiveMisses = 0;
    } else {
      consecutiveMisses += 1;
      if (consecutiveMisses >= 2) break;
    }
    cursor = addDaysIso(cursor, -1);
  }
  return streak;
}

export async function loadVivaWorkspace(
  userId: string,
  todayLogical: string
): Promise<VivaWorkspacePayload> {
  await ensureStarterVivaData(userId);
  const ninetyDaysAgo = addDaysIso(todayLogical, -90);

  const [
    settingsRows,
    sessionRows,
    dossierRows,
    fluencyRows,
    boardRows,
    errorRows,
  ] = await Promise.all([
    db
      .select({ vivaSettings: userSettings.vivaSettings })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1),
    db
      .select()
      .from(vivaDailySessions)
      .where(
        and(
          eq(vivaDailySessions.userId, userId),
          gte(vivaDailySessions.logDate, ninetyDaysAgo)
        )
      )
      .orderBy(desc(vivaDailySessions.logDate)),
    db
      .select()
      .from(vivaDossierEntries)
      .where(eq(vivaDossierEntries.userId, userId))
      .orderBy(asc(vivaDossierEntries.pillar), asc(vivaDossierEntries.createdAt)),
    db
      .select()
      .from(vivaFluencySessions)
      .where(eq(vivaFluencySessions.userId, userId))
      .orderBy(desc(vivaFluencySessions.createdAt))
      .limit(25),
    db
      .select()
      .from(vivaMockBoards)
      .where(eq(vivaMockBoards.userId, userId))
      .orderBy(desc(vivaMockBoards.createdAt))
      .limit(20),
    db
      .select()
      .from(vivaSpokenErrors)
      .where(eq(vivaSpokenErrors.userId, userId))
      .orderBy(desc(vivaSpokenErrors.createdAt))
      .limit(100),
  ]);

  const settings = normalizeVivaSettings(settingsRows[0]?.vivaSettings);

  const recentSessions: VivaDailySessionDTO[] = sessionRows.map((s) => ({
    id: s.id,
    logDate: s.logDate,
    phase: (s.phase === 2 || s.phase === 3 || s.phase === 4
      ? s.phase
      : 1) as VivaPhaseNumber,
    isFloorMode: s.isFloorMode,
    dayTemplate: (s.dayTemplate || "monday") as VivaDayKey,
    phoneticsShadowingDone: s.phoneticsShadowingDone,
    fluencyDrillDone: s.fluencyDrillDone,
    boardSimDone: s.boardSimDone,
    cyclicSighingDone: s.cyclicSighingDone,
    videoAuditDone: s.videoAuditDone,
    minutesLogged: s.minutesLogged,
    notes: s.notes ?? null,
    updatedAt: s.updatedAt.toISOString(),
  }));

  const todaySession =
    recentSessions.find((s) => s.logDate === todayLogical) ?? null;

  const totalDeliberateMinutes = recentSessions.reduce(
    (sum, s) => sum + s.minutesLogged,
    0
  );
  const activeDaysCount = recentSessions.filter(isVivaSessionActive).length;
  const forgivingStreak = computeVivaForgivingStreak(
    recentSessions,
    todayLogical
  );

  const dossier: VivaDossierEntryDTO[] = dossierRows.map((d) => ({
    id: d.id,
    entryKey: d.entryKey,
    pillar: (d.pillar === 2 || d.pillar === 3 || d.pillar === 4
      ? d.pillar
      : 1) as 1 | 2 | 3 | 4,
    title: d.title,
    bulletsEn: d.bulletsEn,
    bulletsBn: d.bulletsBn,
    rehearsedCount: d.rehearsedCount,
    lastRehearsedDate: d.lastRehearsedDate ?? null,
    createdAt: d.createdAt.toISOString(),
  }));

  const fluencySessions: VivaFluencySessionDTO[] = fluencyRows.map((f) => ({
    id: f.id,
    logDate: f.logDate,
    drillType: (f.drillType || "4_3_2") as VivaDrillType,
    topic: f.topic,
    round1Transcript: f.round1Transcript,
    round2Transcript: f.round2Transcript,
    round3Transcript: f.round3Transcript,
    wpm: f.wpm,
    fillerCount: f.fillerCount,
    fillersPerMin: f.fillersPerMin,
    durationSeconds: f.durationSeconds,
    aiFeedback: f.aiFeedbackJson ?? null,
    createdAt: f.createdAt.toISOString(),
  }));

  const mockBoards: VivaMockBoardDTO[] = boardRows.map((b) => ({
    id: b.id,
    logDate: b.logDate,
    boardType: (b.boardType || "ai_3member") as VivaBoardType,
    cadreFocus: b.cadreFocus,
    questionsLog: Array.isArray(b.questionsLogJson) ? b.questionsLogJson : [],
    scores: b.scoresJson ?? null,
    wpm: b.wpm,
    fillersPerMin: b.fillersPerMin,
    videoMutedAuditDone: b.videoMutedAuditDone,
    videoAudioAuditDone: b.videoAudioAuditDone,
    notes: b.notes ?? null,
    createdAt: b.createdAt.toISOString(),
  }));

  const spokenErrors: VivaSpokenErrorDTO[] = errorRows.map((e) => ({
    id: e.id,
    logDate: e.logDate,
    category: (e.category || "preposition") as VivaSpokenErrorCategory,
    slipText: e.slipText,
    targetFix: e.targetFix,
    drillPhrase: e.drillPhrase,
    mastered: e.mastered,
    createdAt: e.createdAt.toISOString(),
  }));

  const errorTallyByCategory: Record<string, number> = {};
  for (const e of spokenErrors) {
    if (!e.mastered) {
      errorTallyByCategory[e.category] =
        (errorTallyByCategory[e.category] ?? 0) + 1;
    }
  }

  return {
    todayLogical,
    settings,
    todaySession,
    recentSessions,
    totalDeliberateMinutes,
    activeDaysCount,
    forgivingStreak,
    dossier,
    fluencySessions,
    mockBoards,
    spokenErrors,
    errorTallyByCategory,
    freeAiConfigured: isVivaFreeAiConfigured(),
  };
}
