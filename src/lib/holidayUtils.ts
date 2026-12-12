import type { HolidaySeedItem } from '../data/holidaysSeed';

export function checkHolidayConflict(
  startDate: string,
  endDate: string,
  holidays: HolidaySeedItem[]
): HolidaySeedItem[] {
  if (!startDate) return [];
  const effectiveEnd = endDate && endDate >= startDate ? endDate : startDate;
  return holidays.filter((h) => h.date >= startDate && h.date <= effectiveEnd);
}

export function isWeekend(dateStr: string): boolean {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  return day === 0 || day === 6;
}

export function addDaysToDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getNextWorkingDay(
  startDateStr: string,
  holidays: HolidaySeedItem[]
): string {
  if (!startDateStr) return startDateStr;
  const holidaySet = new Set(holidays.map((h) => h.date));
  let candidate = startDateStr;
  for (let i = 0; i < 60; i++) {
    if (!isWeekend(candidate) && !holidaySet.has(candidate)) {
      return candidate;
    }
    candidate = addDaysToDateString(candidate, 1);
  }
  return candidate;
}

export function computeReminderTriggerDate(
  targetDateStr: string,
  offsetDays: number
): string {
  // offsetDays: 7 means H-7 (7 days before), -1 means H+1 (1 day after)
  return addDaysToDateString(targetDateStr, -offsetDays);
}

export function formatOffsetLabel(offsetDays: number): string {
  if (offsetDays === 0) return 'Hari-H';
  if (offsetDays > 0) return `H-${offsetDays}`;
  return `H+${Math.abs(offsetDays)}`;
}
