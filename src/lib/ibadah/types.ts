export type PrayerKey = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";

export type PrayerStatus = "none" | "masjid" | "on_time" | "qada" | "missed";

export type DayMode = "normal" | "low_energy" | "travel" | "ramadan";

export type FastingType = "none" | "ramadan" | "mon_thu" | "ayyam_al_beed" | "nafl";

export type HeatmapTier = "none" | "base" | "bonus";

export type AuditAnswer = "yes" | "no" | null;

export interface MuminunAudit {
  khushuSalah: AuditAnswer;
  avoidIdleTalk: AuditAnswer;
  monthlySadaqah: AuditAnswer;
  guardChastity: AuditAnswer;
  trustsCovenants: AuditAnswer;
  guardPrayers: AuditAnswer;
}

export type MuminunAuditKey = keyof MuminunAudit;

export type MuminunCustomQuestions = Partial<Record<MuminunAuditKey, string>>;

export const DEFAULT_MUMINUN_QUESTIONS: Record<MuminunAuditKey, string> = {
  khushuSalah: "Did I pray 5 times today with Khushu & Khudu?",
  avoidIdleTalk: "Did I avoid idle talk & useless scrolling today?",
  monthlySadaqah: "Did I give my monthly Sadaqah / Zakah?",
  guardChastity: "Did I guard my gaze & chastity today (outside & on mobile)?",
  trustsCovenants: "Did I honor my trusts, promises & study commitments today?",
  guardPrayers: "Will I maintain Khushu & guard all 5 Wakt Salah on time?",
};

export interface JumuahChecklist {
  ghusl?: boolean;
  surahKahf?: boolean;
  earlyMasjid?: boolean;
  extraDurood?: boolean;
}

export interface IbadahLogDTO {
  logDate: string;
  hijriDate: string | null;
  dayMode: DayMode;
  fajr: PrayerStatus;
  dhuhr: PrayerStatus;
  asr: PrayerStatus;
  maghrib: PrayerStatus;
  isha: PrayerStatus;
  tahajjudDone: boolean;
  surahMulk: boolean;
  surahMuminun: boolean;
  baqarahLast2: boolean;
  muminunAudit: MuminunAudit;
  fastingType: FastingType;
  jumuahChecklist: JumuahChecklist | null;
  bedtime: string | null;
  wakeupTime: string | null;
  zeroDayTag: string | null;
}

export interface IbadahPatchPayload {
  logDate: string;
  hijriDate?: string | null;
  dayMode?: DayMode;
  fajr?: PrayerStatus;
  dhuhr?: PrayerStatus;
  asr?: PrayerStatus;
  maghrib?: PrayerStatus;
  isha?: PrayerStatus;
  markAllFiveStatus?: Exclude<PrayerStatus, "none">;
  tahajjudDone?: boolean;
  surahMulk?: boolean;
  surahMuminun?: boolean;
  baqarahLast2?: boolean;
  muminunAudit?: Partial<MuminunAudit>;
  fastingType?: FastingType;
  jumuahChecklist?: Partial<JumuahChecklist>;
  bedtime?: string | null;
  wakeupTime?: string | null;
  zeroDayTag?: string | null;
}

export interface ActivityScoreDTO {
  logDate: string;
  ibadahPoints: number;
  studyPoints: number;
  bonusPoints: number;
  totalPoints: number;
  tierAchieved: HeatmapTier;
}

export interface MuminunHistoryPoint {
  logDate: string;
  yesCount: number;
  noCount: number;
  answeredCount: number;
}

export interface QuranLogDTO {
  id: string;
  logDate: string;
  surahNumber: number;
  ayahFrom: number;
  ayahTo: number;
  readWithMeaning: boolean;
  reflectionLine: string | null;
  createdAt: string;
}

export interface DuaDTO {
  id: string;
  title: string;
  arabicText: string | null;
  transliteration: string | null;
  meaningBn: string | null;
  meaningEn: string | null;
  category: string;
  isPinned: boolean;
  createdAt: string;
}

export interface AlAdhanDayData {
  gregorianDate: string;
  weekdayEn: string;
  hijriDay: number;
  hijriMonth: number;
  hijriMonthEn: string;
  hijriMonthAr: string;
  hijriYear: string;
  hijriFormatted: string;
  timings: {
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Maghrib: string;
    Isha: string;
    Imsak: string;
    Midnight: string;
    Firstthird: string;
    Lastthird: string;
  };
}

export interface IbadahSettingsSnapshot {
  displayName: string;
  timezone: string;
  city: string;
  country: string;
  madhab: string;
  calculationMethod: number;
  dayCutoffHour: number;
  lastSadaqahDate: string | null;
  muminunQuestions: MuminunCustomQuestions | null;
  quranTranslationBnId: number;
  quranTranslationEnId: number;
  quranBookmarkSurah: number;
  quranBookmarkAyah: number;
  ramadanMode: boolean;
}

export const DEFAULT_MUMINUN_AUDIT: MuminunAudit = {
  khushuSalah: null,
  avoidIdleTalk: null,
  monthlySadaqah: null,
  guardChastity: null,
  trustsCovenants: null,
  guardPrayers: null,
};

/**
 * Safely normalizes both legacy boolean values and tri-state ("yes" | "no" | null) JSONB values.
 */
export function normalizeMuminunAudit(raw: unknown): MuminunAudit {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const norm = (val: unknown): AuditAnswer => {
    if (val === "yes" || val === true) return "yes";
    if (val === "no") return "no";
    return null;
  };
  return {
    khushuSalah: norm(obj.khushuSalah),
    avoidIdleTalk: norm(obj.avoidIdleTalk),
    monthlySadaqah: norm(obj.monthlySadaqah),
    guardChastity: norm(obj.guardChastity),
    trustsCovenants: norm(obj.trustsCovenants),
    guardPrayers: norm(obj.guardPrayers),
  };
}

export function createEmptyIbadahLog(logDate: string): IbadahLogDTO {
  return {
    logDate,
    hijriDate: null,
    dayMode: "normal",
    fajr: "none",
    dhuhr: "none",
    asr: "none",
    maghrib: "none",
    isha: "none",
    tahajjudDone: false,
    surahMulk: false,
    surahMuminun: false,
    baqarahLast2: false,
    muminunAudit: { ...DEFAULT_MUMINUN_AUDIT },
    fastingType: "none",
    jumuahChecklist: null,
    bedtime: null,
    wakeupTime: null,
    zeroDayTag: null,
  };
}
