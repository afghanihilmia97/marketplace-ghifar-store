import type { Json } from "@/types/database";

export type DayScheduleDisplay = {
  key: string;
  label: string;
  hoursText: string;
  isToday: boolean;
  closed: boolean;
};

const DAYS_ORDERED = [
  { key: "minggu", label: "Minggu", weekdayIndex: 0 },
  { key: "senin", label: "Senin", weekdayIndex: 1 },
  { key: "selasa", label: "Selasa", weekdayIndex: 2 },
  { key: "rabu", label: "Rabu", weekdayIndex: 3 },
  { key: "kamis", label: "Kamis", weekdayIndex: 4 },
  { key: "jumat", label: "Jumat", weekdayIndex: 5 },
  { key: "sabtu", label: "Sabtu", weekdayIndex: 6 },
] as const;

const DISPLAY_ORDER = [
  "senin",
  "selasa",
  "rabu",
  "kamis",
  "jumat",
  "sabtu",
  "minggu",
] as const;

function getJakartaNow(): { dayKey: string; minutesNow: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const weekdayShort =
    parts.find((p) => p.type === "weekday")?.value?.toLowerCase() ?? "mon";
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");

  const map: Record<string, string> = {
    sun: "minggu",
    mon: "senin",
    tue: "selasa",
    wed: "rabu",
    thu: "kamis",
    fri: "jumat",
    sat: "sabtu",
  };

  return {
    dayKey: map[weekdayShort] ?? "senin",
    minutesNow: hour * 60 + minute,
  };
}

function toMinutes(hhmm: string): number | null {
  const match = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function evaluateWibOperatingHours(raw: Json | null | undefined): {
  isOpenNowBySchedule: boolean | null;
  todayHoursText: string | null;
  schedule: DayScheduleDisplay[];
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { isOpenNowBySchedule: null, todayHoursText: null, schedule: [] };
  }

  const record = raw as Record<string, unknown>;
  const { dayKey, minutesNow } = getJakartaNow();
  let isOpenNowBySchedule: boolean | null = null;
  let todayHoursText: string | null = null;

  const schedule: DayScheduleDisplay[] = [];

  for (const key of DISPLAY_ORDER) {
    const meta = DAYS_ORDERED.find((d) => d.key === key);
    const entry = record[key];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const obj = entry as Record<string, unknown>;
    const closed = Boolean(obj.closed);
    const open = typeof obj.open === "string" ? obj.open : "08:00";
    const close = typeof obj.close === "string" ? obj.close : "20:00";
    const hoursText = closed ? "Tutup" : `${open} - ${close} WIB`;
    const isToday = key === dayKey;

    if (isToday) {
      todayHoursText = hoursText;
      if (closed) {
        isOpenNowBySchedule = false;
      } else {
        const openMin = toMinutes(open);
        const closeMin = toMinutes(close);
        if (openMin !== null && closeMin !== null) {
          isOpenNowBySchedule = minutesNow >= openMin && minutesNow <= closeMin;
        }
      }
    }

    schedule.push({
      key,
      label: meta?.label ?? key,
      hoursText,
      isToday,
      closed,
    });
  }

  return { isOpenNowBySchedule, todayHoursText, schedule };
}
