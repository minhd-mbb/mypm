/** Luật lặp của công việc lặp lại trên Lịch. Thuần, dùng chung cho giao diện và API. */
import { addDays, diffDays, duration, todayIso, weekday } from '../../../shared/lib/dates';
import { MAX_NAME_LENGTH } from './changes';
import { STATUSES, type Status } from './types';
import { isDate, isFilledName, isItemId } from './validate';

export type Unit = 'day' | 'week' | 'month' | 'quarter' | 'year';
export const UNITS: readonly Unit[] = ['day', 'week', 'month', 'quarter', 'year'];
export const UNIT_LABEL: Record<Unit, string> = {
  day: 'ngày',
  week: 'tuần',
  month: 'tháng',
  quarter: 'quý',
  year: 'năm',
};
/** Số tháng của một đơn vị tính theo tháng. */
const MONTHS: Partial<Record<Unit, number>> = { month: 1, quarter: 3, year: 12 };

export const MONTH_MODES = ['date', 'weekday'] as const;
export type MonthMode = (typeof MONTH_MODES)[number];

export const MAX_ABBR_LENGTH = 7;
export const MAX_EVERY = 365;
/** Khoảng ngày dài nhất của một lần liệt kê các lần xuất hiện. */
export const MAX_SPAN_DAYS = 400;
/** Tìm lần xuất hiện kế tiếp tối đa trong khoảng này. */
const SEARCH_DAYS = 5 * 366;

/**
 * `monthMode`, `weekday` (0 = Chủ nhật … 6 = thứ Bảy) và `nth` (1–4 là tuần thứ mấy, 5 là cuối cùng) chỉ có nghĩa với
 * tháng, quý, năm; luôn có mặt để đổi đơn vị không làm mất lựa chọn.
 */
export interface Rule {
  unit: Unit;
  every: number;
  monthMode: MonthMode;
  weekday: number;
  nth: number;
}

export interface RecurringTask {
  id: string;
  name: string;
  /** Viết tắt hiện trên badge, 1–7 ký tự. */
  abbr: string;
  /** Áp cho cả việc lặp lại: chỉ To Do, In Progress mới có các lần tương lai. */
  status: Status;
  assignee: string;
  description: string;
  start: string; // YYYY-MM-DD
  end: string | null;
  rule: Rule;
  /** Space hoặc Project được gán; rỗng là việc cũ chưa gán. */
  itemId: string | null;
}

/** Trạng thái đã đóng hoặc tạm dừng: không còn các lần tương lai. */
const NO_FUTURE: readonly Status[] = ['done', 'cancelled', 'pending'];

const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
const parts = (iso: string) => ({ year: Number(iso.slice(0, 4)), month: Number(iso.slice(5, 7)), day: Number(iso.slice(8, 10)) });

/** Ngày `date` có phải thứ `nth` của tháng (5 là cuối cùng) không. */
function isNthWeekday(day: number, monthLength: number, nth: number): boolean {
  return nth >= 5 ? day + 7 > monthLength : Math.ceil(day / 7) === nth;
}

function matchesRule({ start, rule }: Pick<RecurringTask, 'start' | 'rule'>, date: string): boolean {
  const elapsed = diffDays(start, date);
  if (rule.unit === 'day') return elapsed % rule.every === 0;
  if (rule.unit === 'week') return elapsed % (7 * rule.every) === 0;
  const from = parts(start);
  const at = parts(date);
  const months = (at.year - from.year) * 12 + (at.month - from.month);
  if (months % (rule.every * MONTHS[rule.unit]!) !== 0) return false;
  const length = daysInMonth(at.year, at.month);
  if (rule.monthMode === 'date') return at.day === Math.min(from.day, length);
  return weekday(date) === rule.weekday && isNthWeekday(at.day, length, rule.nth);
}

/** Ngày `date` có phải một lần xuất hiện của việc không. `today` dùng cho quy tắc theo trạng thái. */
export function occursOn(task: RecurringTask, date: string, today: string = todayIso()): boolean {
  if (!isDate(date) || date < task.start || (task.end !== null && date > task.end)) return false;
  if (date > today && NO_FUTURE.includes(task.status)) return false;
  return matchesRule(task, date);
}

/** Các lần xuất hiện trong khoảng (gồm hai đầu), theo thứ tự. Khoảng quá `MAX_SPAN_DAYS` ngày thì ném lỗi. */
export function occurrencesBetween(task: RecurringTask, from: string, to: string, today: string = todayIso()): string[] {
  if (from > to) return [];
  if (duration(from, to) > MAX_SPAN_DAYS) throw new Error(`Khoảng ngày dài quá ${MAX_SPAN_DAYS} ngày.`);
  const found: string[] = [];
  // Đếm theo số ngày: so sánh chuỗi `day <= to` không dừng được ở 9999-12-31 vì ngày kế tiếp có dạng "+010000-01-01".
  for (let offset = 0, span = duration(from, to); offset < span; offset++) {
    const day = addDays(from, offset);
    if (occursOn(task, day, today)) found.push(day);
  }
  return found;
}

/** `count` lần xuất hiện đầu tiên từ `from` (gồm cả `from`); ít hơn khi việc hết lần trong khoảng tìm kiếm. */
export function nextOccurrences(task: RecurringTask, from: string, count: number, today: string = todayIso()): string[] {
  const found: string[] = [];
  for (let offset = 0; offset < SEARCH_DAYS && found.length < count; offset++) {
    const day = addDays(from, offset);
    if (task.end !== null && day > task.end) break;
    if (occursOn(task, day, today)) found.push(day);
  }
  return found;
}

/** Luật mặc định của việc mới: mỗi 1 tuần; thứ và tuần thứ mấy lấy từ ngày bắt đầu. */
export function defaultRule(start: string): Rule {
  const { day } = parts(start);
  return { unit: 'week', every: 1, monthMode: 'date', weekday: weekday(start), nth: Math.min(Math.ceil(day / 7), 5) };
}

/** Câu báo lỗi nhập đầu tiên tìm thấy, `null` khi hợp lệ. */
export function ruleProblem(task: RecurringTask): string | null {
  if (!isFilledName(task.name)) return 'Tên không được để trống.';
  if (task.name.length > MAX_NAME_LENGTH) return `Tên tối đa ${MAX_NAME_LENGTH} ký tự.`;
  const abbr = task.abbr.trim();
  if (abbr === '') return 'Viết tắt không được để trống.';
  if (abbr.length > MAX_ABBR_LENGTH) return `Viết tắt tối đa ${MAX_ABBR_LENGTH} ký tự.`;
  return scheduleProblem(task);
}

/** Câu báo lỗi về chu kỳ và ngày (đủ để tính các lần xuất hiện), `null` khi hợp lệ. */
export function scheduleProblem(task: RecurringTask): string | null {
  if (!Number.isInteger(task.rule.every) || task.rule.every < 1 || task.rule.every > MAX_EVERY) {
    return `Chu kỳ lặp từ 1 đến ${MAX_EVERY}.`;
  }
  if (!isDate(task.start)) return 'Ngày bắt đầu không hợp lệ.';
  if (task.end !== null && (!isDate(task.end) || task.end < task.start)) return 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
  return null;
}

const isEnum = <T extends string>(list: readonly T[], value: unknown): value is T => list.includes(value as T);
const inRange = (value: unknown, min: number, max: number) =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

/** Phản hồi từ API là dữ liệu không tin cậy: kiểm một việc lặp lại đúng dạng. */
export function isRecurringTask(value: unknown): value is RecurringTask {
  if (typeof value !== 'object' || value === null) return false;
  const task = value as Record<string, unknown>;
  const rule = (task.rule ?? {}) as Record<string, unknown>;
  return (
    typeof task.id === 'string' &&
    isItemId(task.id) &&
    typeof task.name === 'string' &&
    typeof task.abbr === 'string' &&
    task.abbr.length >= 1 &&
    task.abbr.length <= MAX_ABBR_LENGTH &&
    isEnum(STATUSES, task.status) &&
    typeof task.assignee === 'string' &&
    (task.itemId === null || (typeof task.itemId === 'string' && isItemId(task.itemId))) &&
    typeof task.description === 'string' &&
    isDate(task.start) &&
    (task.end === null || (isDate(task.end) && task.end >= task.start)) &&
    isEnum(UNITS, rule.unit) &&
    inRange(rule.every, 1, MAX_EVERY) &&
    isEnum(MONTH_MODES, rule.monthMode) &&
    inRange(rule.weekday, 0, 6) &&
    inRange(rule.nth, 1, 5)
  );
}

export type OccurrenceState = 'done' | 'missed' | 'today' | 'future';

/** Tình trạng của một lần xuất hiện: đã đánh dấu, bỏ lỡ (quá khứ chưa làm), hôm nay chưa làm, hoặc chưa đến. */
export function occurrenceState(date: string, marked: boolean, today: string = todayIso()): OccurrenceState {
  if (marked) return 'done';
  if (date < today) return 'missed';
  return date === today ? 'today' : 'future';
}
