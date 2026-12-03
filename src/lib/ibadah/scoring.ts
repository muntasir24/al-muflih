import type {
  ActivityScoreDTO,
  HeatmapTier,
  IbadahLogDTO,
  MuminunAudit,
  MuminunHistoryPoint,
  PrayerKey,
  PrayerStatus,
} from "./types";

export const PRAYER_KEYS: PrayerKey[] = [
  "fajr",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

export const MUMINUN_TOTAL = 6;

export function isPrayerCompleted(status: PrayerStatus): boolean {
  return status === "masjid" || status === "on_time" || status === "qada";
}

export function computeMuminunCount(audit?: Partial<MuminunAudit> | null): number {
  if (!audit) return 0;
  return [
    audit.khushuSalah,
    audit.avoidIdleTalk,
    audit.monthlySadaqah,
    audit.guardChastity,
    audit.trustsCovenants,
    audit.guardPrayers,
  ].filter(Boolean).length;
}

export interface IbadahScoreBreakdown {
  ibadahPoints: number;
  bonusPoints: number;
  tierAchieved: HeatmapTier;
  fardCompletedCount: number;
  fardMasjidCount: number;
  allFiveDone: boolean;
  sunnahCount: number;
  surahCount: number;
  muminunCount: number;
  baseMet: boolean;
  bonusMet: boolean;
}

/**
 * Deterministic Two-Tier Ibadah scoring engine (with Surah Al-Mu'minun 23:1-11 Covenant).
 */
export function computeIbadahScore(
  log: IbadahLogDTO,
  hasQuranToday = false
): IbadahScoreBreakdown {
  let ibadahPoints = 0;
  let bonusPoints = 0;
  let fardCompletedCount = 0;
  let fardMasjidCount = 0;

  for (const key of PRAYER_KEYS) {
    const st = log[key];
    if (st === "masjid") {
      ibadahPoints += 10;
      bonusPoints += 3;
      fardCompletedCount += 1;
      fardMasjidCount += 1;
    } else if (st === "on_time") {
      ibadahPoints += 10;
      fardCompletedCount += 1;
    } else if (st === "qada") {
      ibadahPoints += 6;
      fardCompletedCount += 1;
    }
  }

  const sunnahFlags = [
    log.sunnahRawatib?.fajrPre,
    log.sunnahRawatib?.dhuhrPre,
    log.sunnahRawatib?.dhuhrPost,
    log.sunnahRawatib?.maghribPost,
    log.sunnahRawatib?.ishaPost,
  ];
  const sunnahCount = sunnahFlags.filter(Boolean).length;
  bonusPoints += sunnahCount * 2;
  if (log.witrDone) bonusPoints += 5;
  if (log.duhaDone) bonusPoints += 5;
  if (log.tahajjudDone) bonusPoints += 15;
  if (log.qadaCompletedCount > 0) {
    bonusPoints += Math.min(10, log.qadaCompletedCount * 2);
  }

  const surahCount =
    (log.surahMulk ? 1 : 0) +
    (log.surahMuminun ? 1 : 0) +
    (log.baqarahLast2 ? 1 : 0);
  if (log.surahMulk) ibadahPoints += 6;
  if (log.surahMuminun) ibadahPoints += 6;
  if (log.baqarahLast2) ibadahPoints += 4;

  // Surah Al-Mu'minun (23:1-11) self-audit: +5 pts per quality (up to 30), +10 bonus if all 6!
  const muminunCount = computeMuminunCount(log.muminunAudit);
  ibadahPoints += muminunCount * 5;
  if (muminunCount === MUMINUN_TOTAL) {
    bonusPoints += 10;
  }

  if (log.fastingType && log.fastingType !== "none") {
    bonusPoints += 15;
  }

  if (hasQuranToday) {
    bonusPoints += 10;
  }

  const allFiveDone = fardCompletedCount === 5;
  const hasAnySpiritualAnchor = surahCount > 0 || muminunCount >= 2;

  const baseMet =
    log.dayMode === "low_energy"
      ? fardCompletedCount >= 5 || (fardCompletedCount >= 3 && hasAnySpiritualAnchor)
      : allFiveDone;

  const bonusMet = baseMet && bonusPoints >= 20;

  const tierAchieved: HeatmapTier = bonusMet
    ? "bonus"
    : baseMet
    ? "base"
    : "none";

  return {
    ibadahPoints,
    bonusPoints,
    tierAchieved,
    fardCompletedCount,
    fardMasjidCount,
    allFiveDone,
    sunnahCount,
    surahCount,
    muminunCount,
    baseMet,
    bonusMet,
  };
}

export function getHeatmapLevel(score?: ActivityScoreDTO | null): 0 | 1 | 2 | 3 | 4 {
  if (!score) return 0;
  const pts = score.ibadahPoints + score.bonusPoints;
  if (pts <= 0 && score.tierAchieved === "none") return 0;
  if (score.tierAchieved === "bonus" && pts >= 95) return 4;
  if (score.tierAchieved === "bonus" || pts >= 75) return 3;
  if (score.tierAchieved === "base" || pts >= 45) return 2;
  return 1;
}

export function getMuminunHeatmapLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1 || count === 2) return 1;
  if (count === 3 || count === 4) return 2;
  if (count === 5) return 3;
  return 4;
}

export interface ForgivingStreakResult {
  currentStreak: number;
  bestStreak: number;
  graceUsedRecently: boolean;
  todayActive: boolean;
  totalActiveDays: number;
}

function addDaysUtc(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function computeStreakFromActiveSet(
  activeDates: Set<string>,
  todayLogical: string
): ForgivingStreakResult {
  const todayActive = activeDates.has(todayLogical);

  let currentStreak = 0;
  let graceUsedRecently = false;
  let consecutiveMisses = 0;

  let cursor = todayLogical;
  if (!todayActive) {
    cursor = addDaysUtc(todayLogical, -1);
  }

  for (let i = 0; i < 365; i++) {
    if (activeDates.has(cursor)) {
      currentStreak += 1;
      consecutiveMisses = 0;
    } else {
      consecutiveMisses += 1;
      if (consecutiveMisses >= 2) break;
      const prevDay = addDaysUtc(cursor, -1);
      if (activeDates.has(prevDay)) {
        graceUsedRecently = true;
      } else {
        break;
      }
    }
    cursor = addDaysUtc(cursor, -1);
  }

  const sorted = Array.from(activeDates).sort();
  let bestStreak = currentStreak;
  let run = 0;
  let prev: string | null = null;
  for (const dateStr of sorted) {
    if (!prev) {
      run = 1;
    } else {
      const diffMs =
        Date.parse(`${dateStr}T00:00:00Z`) - Date.parse(`${prev}T00:00:00Z`);
      const diffDays = Math.round(diffMs / 86400000);
      run = diffDays === 1 || diffDays === 2 ? run + 1 : 1;
    }
    if (run > bestStreak) bestStreak = run;
    prev = dateStr;
  }

  return {
    currentStreak,
    bestStreak,
    graceUsedRecently,
    todayActive,
    totalActiveDays: activeDates.size,
  };
}

export function computeForgivingStreak(
  scores: ActivityScoreDTO[],
  todayLogical: string
): ForgivingStreakResult {
  const activeDates = new Set<string>();
  for (const s of scores) {
    if (
      s.tierAchieved === "base" ||
      s.tierAchieved === "bonus" ||
      s.ibadahPoints >= 45
    ) {
      activeDates.add(s.logDate);
    }
  }
  return computeStreakFromActiveSet(activeDates, todayLogical);
}

/**
 * Forgiving Streak specifically for Surah Al-Mu'minun (23:1-11).
 * A day counts as active when >= 4 of 6 qualities are fulfilled.
 */
export function computeMuminunStreak(
  history: MuminunHistoryPoint[],
  todayLogical: string
): ForgivingStreakResult {
  const activeDates = new Set<string>();
  for (const h of history) {
    if (h.completedCount >= 4) {
      activeDates.add(h.logDate);
    }
  }
  return computeStreakFromActiveSet(activeDates, todayLogical);
}

export interface CodeforcesRatingPoint {
  logDate: string;
  rating: number;
  delta: number;
  ibadahPts: number;
  muminunCount: number;
}

export interface CodeforcesRankInfo {
  title: string;
  color: string;
  bgTint: string;
}

export function getCodeforcesRank(rating: number): CodeforcesRankInfo {
  if (rating >= 2100) {
    return { title: "Al-Firdaws Grandmaster", color: "#B91C1C", bgTint: "#FEF2F2" };
  }
  if (rating >= 1900) {
    return { title: "Al-Muflih Master", color: "#D97706", bgTint: "#FFFBEB" };
  }
  if (rating >= 1600) {
    return { title: "Steadfast Expert", color: "#1D4ED8", bgTint: "#EFF6FF" };
  }
  if (rating >= 1400) {
    return { title: "Dedicated Specialist", color: "#0F766E", bgTint: "#F0FDFA" };
  }
  if (rating >= 1200) {
    return { title: "Consistent Pupil", color: "#15803D", bgTint: "#ECFDF3" };
  }
  return { title: "Seeker (Newbie)", color: "#52525B", bgTint: "#F4F4F5" };
}

/**
 * Builds a Codeforces-style 30-day rating trajectory starting at 1200.
 * - Strong Ibadah + Al-Mu'minun day -> positive delta (+10 to +45)
 * - Partial day -> small positive or flat (+2 to +8)
 * - Missed day (after first logged day) -> gentle negative delta (-12)
 */
export function computeCodeforcesRatingHistory(
  scoresMap: Record<string, ActivityScoreDTO>,
  muminunMap: Record<string, MuminunHistoryPoint>,
  todayLogical: string,
  days = 30
): CodeforcesRatingPoint[] {
  const result: CodeforcesRatingPoint[] = [];
  let rating = 1200;
  let started = false;

  for (let i = days - 1; i >= 0; i--) {
    const d = addDaysUtc(todayLogical, -i);
    const sc = scoresMap[d];
    const mm = muminunMap[d];
    const ibadahPts = sc ? sc.ibadahPoints + sc.bonusPoints : 0;
    const muminunCount = mm?.completedCount ?? 0;

    if (ibadahPts > 0 || muminunCount > 0) {
      started = true;
    }

    let delta = 0;
    if (started) {
      if (ibadahPts === 0 && muminunCount === 0) {
        // Only penalize past missed days, never penalize today while still in progress
        delta = d === todayLogical ? 0 : -12;
      } else {
        const baseGain = Math.round(ibadahPts / 4);
        const muminunGain = muminunCount * 3;
        const tierBoost =
          sc?.tierAchieved === "bonus"
            ? 12
            : sc?.tierAchieved === "base"
            ? 5
            : -4;
        delta = Math.max(-10, Math.min(48, baseGain + muminunGain + tierBoost - 10));
      }
      rating = Math.max(800, rating + delta);
    }

    result.push({
      logDate: d,
      rating,
      delta,
      ibadahPts,
      muminunCount,
    });
  }

  return result;
}
