import type {
  ActivityScoreDTO,
  HeatmapTier,
  IbadahLogDTO,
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

export function isPrayerCompleted(status: PrayerStatus): boolean {
  return status === "masjid" || status === "on_time" || status === "qada";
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
  baseMet: boolean;
  bonusMet: boolean;
}

/**
 * Deterministic Two-Tier Ibadah scoring engine.
 * - Base Tier: All 5 Fard completed (or >= 3 Fard + any Surah/Dhikr in Low-Energy Mode).
 * - Bonus Tier: Base Tier + >= 25 bonus points (Tahajjud, Masjid/Jama'at, Sunnah, Surahs, Adhkar, Fasting, Quran).
 */
export function computeIbadahScore(
  log: IbadahLogDTO,
  targets: { istighfarTarget: number; duroodTarget: number },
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

  const istighfarTarget = Math.max(1, targets.istighfarTarget || 100);
  const duroodTarget = Math.max(1, targets.duroodTarget || 100);
  const istighfarRatio = Math.min(1, (log.istighfarCount || 0) / istighfarTarget);
  const duroodRatio = Math.min(1, (log.duroodCount || 0) / duroodTarget);

  ibadahPoints += Math.round(istighfarRatio * 10) + Math.round(duroodRatio * 10);
  if (istighfarRatio >= 1) bonusPoints += 4;
  if (duroodRatio >= 1) bonusPoints += 4;

  if (log.fastingType && log.fastingType !== "none") {
    bonusPoints += 15;
  }

  if (hasQuranToday) {
    bonusPoints += 10;
  }

  const allFiveDone = fardCompletedCount === 5;
  const hasAnySpiritualAnchor =
    surahCount > 0 || (log.istighfarCount || 0) >= 33 || (log.duroodCount || 0) >= 33;

  const baseMet =
    log.dayMode === "low_energy"
      ? fardCompletedCount >= 5 || (fardCompletedCount >= 3 && hasAnySpiritualAnchor)
      : allFiveDone;

  const bonusMet = baseMet && bonusPoints >= 25;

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

/**
 * Forgiving Streak ("Never Miss Twice"):
 * A single missed day does NOT break the streak if the previous day was active.
 * Two consecutive missed days reset the streak.
 */
export function computeForgivingStreak(
  scores: ActivityScoreDTO[],
  todayLogical: string
): ForgivingStreakResult {
  const activeDates = new Set<string>();
  for (const s of scores) {
    const active =
      s.tierAchieved === "base" ||
      s.tierAchieved === "bonus" ||
      s.ibadahPoints >= 45;
    if (active) activeDates.add(s.logDate);
  }

  const todayActive = activeDates.has(todayLogical);

  // Walk backwards from today (or yesterday if today isn't logged yet)
  let currentStreak = 0;
  let graceUsedRecently = false;
  let consecutiveMisses = 0;

  let cursor = todayLogical;
  // If today is not yet active, start checking from yesterday without counting today as a miss
  if (!todayActive) {
    cursor = addDaysUtc(todayLogical, -1);
  }

  for (let i = 0; i < 365; i++) {
    if (activeDates.has(cursor)) {
      currentStreak += 1;
      consecutiveMisses = 0;
    } else {
      consecutiveMisses += 1;
      if (consecutiveMisses >= 2) {
        break;
      }
      // Allow 1 grace day only if there is an active day before it
      const prevDay = addDaysUtc(cursor, -1);
      if (activeDates.has(prevDay)) {
        graceUsedRecently = true;
      } else {
        break;
      }
    }
    cursor = addDaysUtc(cursor, -1);
  }

  // Compute best forgiving streak across sorted dates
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
      if (diffDays === 1 || diffDays === 2) {
        run += 1;
      } else {
        run = 1;
      }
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
