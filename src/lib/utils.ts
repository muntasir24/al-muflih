import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Returns YYYY-MM-DD in the user's timezone (default Asia/Dhaka),
 * respecting the Islamic late-night cutoff hour (default 4 AM).
 */
export function getLogicalDateString(
  timezone = "Asia/Dhaka",
  dayCutoffHour = 4,
  now = new Date()
): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;

  const dateObj = new Date(Date.UTC(year, month - 1, day));
  if (hour < dayCutoffHour) {
    dateObj.setUTCDate(dateObj.getUTCDate() - 1);
  }

  return dateObj.toISOString().slice(0, 10);
}
