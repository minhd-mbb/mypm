/** Ngày lễ do Superadmin khai báo, dùng để đánh dấu ngày nghỉ trong file xuất. Web và API dùng chung. */
import { addDays } from '../../../shared/lib/dates';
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

export function isHoliday(value: unknown): value is Holiday {
  if (typeof value !== 'object' || value === null) return false;
  const { date, name } = value as Record<string, unknown>;
  return isDate(date) && typeof name === 'string' && name.length <= MAX_HOLIDAY_NAME;
}
