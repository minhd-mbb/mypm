/** Ngày lễ do Superadmin khai báo, dùng để đánh dấu ngày nghỉ trong file xuất. Web và API dùng chung. */
import { addDays, diffDays, weekday } from '../../../shared/lib/dates';
import { isDate } from './validate';

export interface Holiday {
  date: string;
  name: string;
}

export const MAX_HOLIDAY_NAME = 100;
/** Số ngày nhiều nhất của một lần thêm. */
export const MAX_HOLIDAY_RANGE = 31;

/** Các ngày từ `from` tới `to`, gồm cả hai đầu; rỗng khi ngược hoặc dài quá `MAX_HOLIDAY_RANGE`. */
export function holidayDates(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let day = from; day <= to && dates.length <= MAX_HOLIDAY_RANGE; day = addDays(day, 1)) dates.push(day);
  return dates.length > MAX_HOLIDAY_RANGE ? [] : dates;
}

const isWeekend = (date: string) => weekday(date) === 0 || weekday(date) === 6;

/**
 * Số ngày làm việc (không tính thứ Bảy, Chủ nhật, ngày lễ) sau `today` đến hết `end`. Quá hạn thì âm: số ngày làm
 * việc sau `end` đến hết `today`.
 */
export function workingDaysLeft(today: string, end: string, holidays: ReadonlySet<string>): number {
  const overdue = end < today;
  const [from, to] = overdue ? [end, today] : [today, end];
  const days = diffDays(from, to);
  // Trọn tuần có 5 ngày làm việc; chỉ phần lẻ mới phải đếm từng ngày.
  let count = Math.floor(days / 7) * 5;
  for (let i = days - (days % 7) + 1; i <= days; i++) if (!isWeekend(addDays(from, i))) count++;
  for (const date of holidays) if (date > from && date <= to && !isWeekend(date)) count--;
  return overdue ? 0 - count : count;
}

export function isHoliday(value: unknown): value is Holiday {
  if (typeof value !== 'object' || value === null) return false;
  const { date, name } = value as Record<string, unknown>;
  return isDate(date) && typeof name === 'string' && name.length <= MAX_HOLIDAY_NAME;
}
