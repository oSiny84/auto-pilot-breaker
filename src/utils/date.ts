import { eachDayOfInterval, format, parse, subDays } from 'date-fns';
import { ko } from 'date-fns/locale';
import type { DateRange, ExportRangeKey } from '../types';

/** Current ISO timestamp. */
export function nowIso(): string {
  return new Date().toISOString();
}

/** 'yyyy-MM-dd' for the given date (defaults to today). */
export function toDateStr(d: Date = new Date()): string {
  return format(d, 'yyyy-MM-dd');
}

/** Today as 'yyyy-MM-dd'. */
export function todayStr(): string {
  return toDateStr(new Date());
}

/** Current wall-clock time as 'HH:mm'. */
export function currentTimeStr(d: Date = new Date()): string {
  return format(d, 'HH:mm');
}

/** Parse a 'yyyy-MM-dd' string into a local Date. */
export function parseDateStr(dateStr: string): Date {
  return parse(dateStr, 'yyyy-MM-dd', new Date());
}

/** Friendly Korean date, e.g. "2026년 6월 8일 (월)". */
export function formatDateKo(dateStr: string): string {
  try {
    return format(parseDateStr(dateStr), 'yyyy년 M월 d일 (EEE)', { locale: ko });
  } catch {
    return dateStr;
  }
}

/** Short Korean date, e.g. "6월 8일 (월)". */
export function formatDateShortKo(dateStr: string): string {
  try {
    return format(parseDateStr(dateStr), 'M월 d일 (EEE)', { locale: ko });
  } catch {
    return dateStr;
  }
}

/** Friendly time from an ISO string, e.g. "오후 1:30". */
export function formatTimeKo(iso: string): string {
  try {
    return format(new Date(iso), 'a h:mm', { locale: ko });
  } catch {
    return '';
  }
}

/** Convert 'HH:mm' to minutes since midnight. */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map((v) => parseInt(v, 10));
  return (h || 0) * 60 + (m || 0);
}

/** True if the given 'HH:mm' is earlier than `ref` on the same day. */
export function isTimePast(time: string, ref: Date = new Date()): boolean {
  const refMinutes = ref.getHours() * 60 + ref.getMinutes();
  return refMinutes > timeToMinutes(time);
}

/** All 'yyyy-MM-dd' strings in [start, end] inclusive. */
export function eachDateStr(start: string, end: string): string[] {
  try {
    return eachDayOfInterval({ start: parseDateStr(start), end: parseDateStr(end) }).map(
      (d) => toDateStr(d),
    );
  } catch {
    return [];
  }
}

/** Resolve an export range key (plus optional custom range) into concrete dates. */
export function rangeForKey(key: ExportRangeKey, custom?: DateRange): DateRange {
  const end = todayStr();
  switch (key) {
    case 'today':
      return { start: end, end };
    case 'last7':
      return { start: toDateStr(subDays(new Date(), 6)), end };
    case 'last30':
      return { start: toDateStr(subDays(new Date(), 29)), end };
    case 'all':
      return { start: '1970-01-01', end: '9999-12-31' };
    case 'custom':
      return custom ?? { start: end, end };
    default:
      return { start: end, end };
  }
}

/** True if a 'yyyy-MM-dd' date is within [range.start, range.end] inclusive. */
export function inRange(dateStr: string, range: DateRange): boolean {
  return dateStr >= range.start && dateStr <= range.end;
}
