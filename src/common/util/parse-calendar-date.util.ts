import { DATE_OF_BIRTH_PATTERN } from '../constant/user.constant.js';

const CALENDAR_MONTH_OFFSET = 1;

export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

export function parseCalendarDate(value: string): CalendarDateParts | null {
  const match = DATE_OF_BIRTH_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const monthIndex = month - CALENDAR_MONTH_OFFSET;
  const utcDate = new Date(Date.UTC(year, monthIndex, day));

  const isExactCalendarDate =
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === monthIndex &&
    utcDate.getUTCDate() === day;

  if (!isExactCalendarDate) {
    return null;
  }

  return { year, month, day };
}

export function isCalendarDateInFutureUtc(date: CalendarDateParts): boolean {
  const now = new Date();
  const targetTimestamp = Date.UTC(
    date.year,
    date.month - CALENDAR_MONTH_OFFSET,
    date.day,
  );
  const todayUtcTimestamp = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );

  return targetTimestamp > todayUtcTimestamp;
}
