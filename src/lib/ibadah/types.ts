export type PrayerKey = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";

export type PrayerStatus = "none" | "masjid" | "on_time" | "qada" | "missed";

export type DayMode = "normal" | "low_energy" | "travel" | "ramadan";

export type FastingType = "none" | "ramadan" | "mon_thu" | "ayyam_al_beed" | "nafl";

export type HeatmapTier = "none" | "base" | "bonus";

export interface SunnahRawatib {
  fajrPre: boolean;
  dhuhrPre: boolean;
  dhuhrPost: boolean;
  maghribPost: boolean;
  ishaPost: boolean;
}

export interface MuminunAudit {
  khushuSalah: boolean;
  avoidIdleTalk: boolean;
  monthlySadaqah: boolean;
  guardChastity: boolean;
  trustsCovenants: boolean;
  guardPrayers: boolean;
}

export type MuminunAuditKey = keyof MuminunAudit;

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
  sunnahRawatib: SunnahRawatib;
  witrDone: boolean;
  duhaDone: boolean;
  tahajjudDone: boolean;
  qadaCompletedCount: number;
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

/**
 * Partial patch payload for rapid-click-safe atomic updates.
 */
export interface IbadahPatchPayload {
  logDate: string;
  hijriDate?: string | null;
  dayMode?: DayMode;
  fajr?: PrayerStatus;
  dhuhr?: PrayerStatus;
  asr?: PrayerStatus;
  maghrib?: PrayerStatus;
  isha?: PrayerStatus;
  markAllFiveStatus?: Exclude<PrayerStatus, "none" | "missed">;
  sunnahRawatib?: Partial<SunnahRawatib>;
  witrDone?: boolean;
  duhaDone?: boolean;
  tahajjudDone?: boolean;
  qadaCompletedCount?: number;
  qadaDelta?: number;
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
  completedCount: number;
  monthlySadaqah: boolean;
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
  quranTranslationBnId: number;
  quranTranslationEnId: number;
  quranBookmarkSurah: number;
  quranBookmarkAyah: number;
  ramadanMode: boolean;
}

export const DEFAULT_SUNNAH_RAWATIB: SunnahRawatib = {
  fajrPre: false,
  dhuhrPre: false,
  dhuhrPost: false,
  maghribPost: false,
  ishaPost: false,
};

export const DEFAULT_MUMINUN_AUDIT: MuminunAudit = {
  khushuSalah: false,
  avoidIdleTalk: false,
  monthlySadaqah: false,
  guardChastity: false,
  trustsCovenants: false,
  guardPrayers: false,
};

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
    sunnahRawatib: { ...DEFAULT_SUNNAH_RAWATIB },
    witrDone: false,
    duhaDone: false,
    tahajjudDone: false,
    qadaCompletedCount: 0,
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
