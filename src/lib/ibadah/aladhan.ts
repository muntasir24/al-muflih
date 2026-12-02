import type { AlAdhanDayData } from "./types";

function cleanTime(raw?: string): string {
  if (!raw) return "00:00";
  const match = raw.match(/(\d{1,2}:\d{2})/);
  if (!match) return "00:00";
  const [h, m] = match[1].split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

function ddMmYyyyToIso(raw: string): string {
  const [dd, mm, yyyy] = raw.split("-");
  if (!dd || !mm || !yyyy) return raw;
  return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
}

interface RawAlAdhanItem {
  timings: Record<string, string>;
  date: {
    gregorian: {
      date: string;
      weekday: { en: string };
    };
    hijri: {
      day: string;
      month: { number: number; en: string; ar: string };
      year: string;
    };
  };
}

/**
 * Fetches an entire Gregorian month of prayer timings from AlAdhan API
 * and caches it in Next.js Data Cache for 7 days.
 */
export async function fetchMonthlyPrayerCalendar(params: {
  city: string;
  country: string;
  method: number;
  madhab: string;
  year: number;
  month: number;
  timeoutMs?: number;
}): Promise<Record<string, AlAdhanDayData>> {
  const school = params.madhab.toLowerCase() === "hanafi" ? 1 : 0;
  const url =
    `https://api.aladhan.com/v1/calendarByCity/${params.year}/${params.month}` +
    `?city=${encodeURIComponent(params.city)}` +
    `&country=${encodeURIComponent(params.country)}` +
    `&method=${params.method}` +
    `&school=${school}`;

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    params.timeoutMs ?? 4000
  );

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 60 * 60 * 24 * 7 },
    });

    if (!res.ok) {
      throw new Error(`AlAdhan HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      code: number;
      data?: RawAlAdhanItem[];
    };

    const map: Record<string, AlAdhanDayData> = {};
    for (const item of json.data ?? []) {
      const iso = ddMmYyyyToIso(item.date.gregorian.date);
      const hijriDay = Number(item.date.hijri.day) || 1;
      const hijriMonth = Number(item.date.hijri.month.number) || 1;
      const hijriMonthEn = item.date.hijri.month.en || "";
      const hijriMonthAr = item.date.hijri.month.ar || "";
      const hijriYear = item.date.hijri.year || "";

      map[iso] = {
        gregorianDate: iso,
        weekdayEn: item.date.gregorian.weekday.en || "",
        hijriDay,
        hijriMonth,
        hijriMonthEn,
        hijriMonthAr,
        hijriYear,
        hijriFormatted: `${hijriDay} ${hijriMonthEn} ${hijriYear} AH`,
        timings: {
          Fajr: cleanTime(item.timings.Fajr),
          Sunrise: cleanTime(item.timings.Sunrise),
          Dhuhr: cleanTime(item.timings.Dhuhr),
          Asr: cleanTime(item.timings.Asr),
          Maghrib: cleanTime(item.timings.Maghrib),
          Isha: cleanTime(item.timings.Isha),
          Imsak: cleanTime(item.timings.Imsak),
          Midnight: cleanTime(item.timings.Midnight),
          Firstthird: cleanTime(item.timings.Firstthird),
          Lastthird: cleanTime(item.timings.Lastthird),
        },
      };
    }

    return map;
  } finally {
    clearTimeout(timer);
  }
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getNowSecondsInTimezone(
  timezone = "Asia/Dhaka",
  now = new Date()
): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const s = Number(parts.find((p) => p.type === "second")?.value ?? 0);
  return h * 3600 + m * 60 + s;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
    s
  ).padStart(2, "0")}`;
}

export function format12Hour(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(":").map(Number);
  const h = hRaw || 0;
  const m = mRaw || 0;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export interface LivePrayerStatus {
  currentWindowLabel: string;
  nextPrayerName: string;
  nextPrayerTime: string;
  secondsUntilNext: number;
  windowProgressPct: number;
  tahajjudStart: string;
  tahajjudEnd: string;
  isInTahajjudWindow: boolean;
  tahajjudCountdownSeconds: number;
}

export function computeLivePrayerStatus(
  todayData: AlAdhanDayData,
  timezone = "Asia/Dhaka",
  now = new Date()
): LivePrayerStatus {
  const nowSec = getNowSecondsInTimezone(timezone, now);
  const t = todayData.timings;

  const schedule = [
    { name: "Fajr", time: t.Fajr, sec: timeToMinutes(t.Fajr) * 60 },
    { name: "Sunrise", time: t.Sunrise, sec: timeToMinutes(t.Sunrise) * 60 },
    { name: "Dhuhr", time: t.Dhuhr, sec: timeToMinutes(t.Dhuhr) * 60 },
    { name: "Asr", time: t.Asr, sec: timeToMinutes(t.Asr) * 60 },
    { name: "Maghrib", time: t.Maghrib, sec: timeToMinutes(t.Maghrib) * 60 },
    { name: "Isha", time: t.Isha, sec: timeToMinutes(t.Isha) * 60 },
  ];

  // Determine current window & next prayer
  const nextIdx = schedule.findIndex((item) => item.sec > nowSec);
  let currentWindowLabel = "Post-Isha / Night";
  let nextPrayerName = "Fajr";
  let nextPrayerTime = t.Fajr;
  let secondsUntilNext = 0;
  let windowProgressPct = 0;

  if (nextIdx === -1) {
    // After Isha before midnight
    const ishaSec = schedule[5].sec;
    const fajrNextSec = schedule[0].sec + 86400;
    currentWindowLabel = "Isha -> Fajr";
    nextPrayerName = "Fajr";
    nextPrayerTime = t.Fajr;
    secondsUntilNext = fajrNextSec - nowSec;
    windowProgressPct = Math.min(
      100,
      Math.max(0, Math.round(((nowSec - ishaSec) / (fajrNextSec - ishaSec)) * 100))
    );
  } else if (nextIdx === 0) {
    // After midnight before Fajr
    const ishaPrevSec = schedule[5].sec - 86400;
    const fajrSec = schedule[0].sec;
    currentWindowLabel = "Late Night / Suhoor";
    nextPrayerName = "Fajr";
    nextPrayerTime = t.Fajr;
    secondsUntilNext = fajrSec - nowSec;
    windowProgressPct = Math.min(
      100,
      Math.max(0, Math.round(((nowSec - ishaPrevSec) / (fajrSec - ishaPrevSec)) * 100))
    );
  } else {
    const prev = schedule[nextIdx - 1];
    const next = schedule[nextIdx];
    currentWindowLabel = `${prev.name} -> ${next.name}`;
    nextPrayerName = next.name;
    nextPrayerTime = next.time;
    secondsUntilNext = next.sec - nowSec;
    windowProgressPct = Math.min(
      100,
      Math.max(0, Math.round(((nowSec - prev.sec) / Math.max(1, next.sec - prev.sec)) * 100))
    );
  }

  // Last Third of the Night (Tahajjud Window): from AlAdhan Lastthird until Fajr
  // Fallback calculation if Lastthird missing: Maghrib + 2/3 * nightDuration
  let lastThirdSec = timeToMinutes(t.Lastthird) * 60;
  const fajrSec = timeToMinutes(t.Fajr) * 60;
  const maghribSec = timeToMinutes(t.Maghrib) * 60;

  if (!t.Lastthird || t.Lastthird === "00:00") {
    const nightDuration = fajrSec + 86400 - maghribSec;
    lastThirdSec = (maghribSec + Math.round((nightDuration * 2) / 3)) % 86400;
  }

  const tahajjudStart = `${String(Math.floor(lastThirdSec / 3600)).padStart(
    2,
    "0"
  )}:${String(Math.floor((lastThirdSec % 3600) / 60)).padStart(2, "0")}`;

  // Handle midnight wrap (Lastthird is typically 01:00–03:30 AM, Fajr is 04:00–05:30 AM)
  const isInTahajjudWindow =
    lastThirdSec < fajrSec
      ? nowSec >= lastThirdSec && nowSec < fajrSec
      : nowSec >= lastThirdSec || nowSec < fajrSec;

  let tahajjudCountdownSeconds = 0;
  if (isInTahajjudWindow) {
    tahajjudCountdownSeconds =
      fajrSec >= nowSec ? fajrSec - nowSec : fajrSec + 86400 - nowSec;
  } else {
    tahajjudCountdownSeconds =
      lastThirdSec >= nowSec
        ? lastThirdSec - nowSec
        : lastThirdSec + 86400 - nowSec;
  }

  return {
    currentWindowLabel,
    nextPrayerName,
    nextPrayerTime,
    secondsUntilNext,
    windowProgressPct,
    tahajjudStart,
    tahajjudEnd: t.Fajr,
    isInTahajjudWindow,
    tahajjudCountdownSeconds,
  };
}

export interface HijriPromptState {
  isFriday: boolean;
  isAyyamAlBeed: boolean;
  isMonOrThu: boolean;
  isRamadan: boolean;
}

export function detectHijriPrompts(
  dayData: AlAdhanDayData | null,
  ramadanModeSetting: boolean,
  fallbackDateIso: string
): HijriPromptState {
  let weekday = dayData?.weekdayEn?.toLowerCase() ?? "";
  if (!weekday) {
    const [y, m, d] = fallbackDateIso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const names = [
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ];
    weekday = names[dt.getUTCDay()];
  }

  const hijriDay = dayData?.hijriDay ?? 0;
  const hijriMonth = dayData?.hijriMonth ?? 0;

  return {
    isFriday: weekday === "friday",
    isAyyamAlBeed: hijriDay === 13 || hijriDay === 14 || hijriDay === 15,
    isMonOrThu: weekday === "monday" || weekday === "thursday",
    isRamadan: ramadanModeSetting || hijriMonth === 9,
  };
}
