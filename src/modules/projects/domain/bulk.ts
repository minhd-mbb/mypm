/**
 * Đọc ô "Thêm nhiều": mỗi dòng một mục, `tiêu đề, bắt đầu, kết thúc, số ngày`; số dấu `-` đầu dòng là
 * độ sâu so với cấp đang thêm.
 */
import { addDays, duration } from '../../../shared/lib/dates';
import { MAX_NAME_LENGTH } from './changes';
import { MAX_DURATION, spanDates, type Dates } from './tree';
import { depthOf, TYPE_LABEL, TYPES, type ItemType } from './types';
import { isDate } from './validate';

export const MAX_BULK_LINES = 50;
/** Tính cả cấp đang thêm. */
const MAX_LEVELS = 3;

/** Space, Project cần key riêng nên chỉ thêm từng mục. */
export const canBulk = (type: ItemType): boolean => depthOf(type) >= depthOf('epic');

export interface BulkRow {
  /** Số dòng trong ô chữ, từ 1. */
  line: number;
  depth: number;
  /** `null` khi cấp của dòng không hợp lệ. */
  type: ItemType | null;
  /** Vị trí của dòng cha trong `rows`; `null` khi nằm ngay dưới mục đang thêm. */
  parent: number | null;
  name: string;
  start?: string;
  end?: string;
  /** Ngày sau khi tính theo cấp dưới, nếu khác ngày của dòng. */
  rolled: Dates | null;
  error: string | null;
}

export interface BulkOptions {
  type: ItemType;
  today: string;
}

const NUMBER = /^\d+$/;
/** Trông như ngày, kể cả viết sai: được coi là trường để còn báo lỗi. */
const DATE_LIKE = /^\d{1,2}[/.-]\d{1,2}([/.-]\d+)?$/;
const DATE = /^(\d{1,2})([/.-])(\d{1,2})(?:\2(\d{4}|\d{2}))?$/;
const isField = (part: string) => part === '' || NUMBER.test(part) || DATE_LIKE.test(part);

/** Tách phần tiêu đề và các trường ở cuối dòng (tối đa ba). */
function split(text: string): { name: string; fields: string[] } {
  const parts = text.split(',');
  const fields: string[] = [];
  while (parts.length > 1 && fields.length < 3 && isField(parts[parts.length - 1].trim())) {
    fields.unshift(parts.pop()!.trim());
  }
  while (fields.length > 0 && fields[fields.length - 1] === '') fields.pop();
  return { name: parts.join(',').trim(), fields };
}

function toDate(text: string, today: string): string | null {
  const match = DATE.exec(text);
  if (!match) return null;
  const [, day, , month, year] = match;
  const full = year === undefined ? today.slice(0, 4) : year.length === 2 ? `20${year}` : year;
  const iso = `${full}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isDate(iso) ? iso : null;
}

type Fields = { start?: string; end?: string; days?: number } | { error: string };

/** Thứ tự: ngày bắt đầu, ngày kết thúc, số ngày; phần để trống giữ chỗ. */
function readFields(fields: string[], today: string): Fields {
  const found: { start?: string; end?: string; days?: number } = {};
  let slot = 0;
  for (const field of fields) {
    if (found.days !== undefined) return { error: 'Số ngày phải đứng cuối, sau các ngày.' };
    if (field === '') {
      slot++;
    } else if (NUMBER.test(field)) {
      const days = Number(field);
      if (days < 1 || days > MAX_DURATION) return { error: `Số ngày phải từ 1 đến ${MAX_DURATION}.` };
      found.days = days;
    } else {
      if (slot > 1) return { error: 'Một dòng chỉ có tối đa hai ngày: bắt đầu và kết thúc.' };
      const date = toDate(field, today);
      if (!date) return { error: `Ngày không hợp lệ: ${field}. Viết ngày/tháng hoặc ngày/tháng/năm.` };
      found[slot === 0 ? 'start' : 'end'] = date;
      slot++;
    }
  }
  return found;
}

/** Ngày của một dòng; không ghi thì để trống. */
function resolve(fields: Fields): Dates & { error: string | null } {
  if ('error' in fields) return { error: fields.error };
  const { start, end, days } = fields;
  if (start && end && end < start) return { start, end, error: 'Ngày kết thúc trước ngày bắt đầu.' };
  if (days === undefined) return { start, end, error: null };
  if (start && end) {
    const mismatch = duration(start, end) !== days;
    return { start, end, error: mismatch ? 'Số ngày không khớp với hai ngày đã ghi.' : null };
  }
  if (end) return { start: addDays(end, 1 - days), end, error: null };
  if (start) return { start, end: addDays(start, days - 1), error: null };
  return { error: 'Có số ngày thì cần ghi ngày bắt đầu hoặc ngày kết thúc.' };
}

/** Mục có cấp dưới lấy ngày sớm nhất và muộn nhất của cấp dưới (cùng quy tắc của cây). */
function rollUp(rows: BulkRow[]): void {
  const below = new Map<number, Dates[]>();
  for (let index = rows.length - 1; index >= 0; index--) {
    const row = rows[index];
    const children = below.get(index);
    const own = children ? spanDates(children) : { start: row.start, end: row.end };
    if (children && (own.start !== row.start || own.end !== row.end)) row.rolled = own;
    if (row.parent === null || row.type === null) continue;
    below.set(row.parent, [...(below.get(row.parent) ?? []), own]);
  }
}

export function parseBulk(text: string, { type, today }: BulkOptions): { rows: BulkRow[]; problem: string | null } {
  const top = depthOf(type);
  const levels = Math.min(MAX_LEVELS, TYPES.length - top);
  const rows: BulkRow[] = [];
  /** Dòng cha đang mở ở từng độ sâu. */
  const stack: number[] = [];

  text.split(/\r?\n/).forEach((raw, index) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const depth = /^-*/.exec(trimmed)![0].length;
    const { name, fields } = split(trimmed.slice(depth).trim());

    // Dán từ bảng tính: các ô ngăn bằng Tab sẽ lẫn vào tiêu đề nếu không chặn.
    const tabbed = name.includes('\t') || fields.some((field) => field.includes('\t'));

    let levelError: string | null = null;
    if (depth >= levels) {
      levelError =
        levels === 1
          ? `${TYPE_LABEL[type]} không có cấp dưới: bỏ dấu - ở đầu dòng.`
          : `Dòng sâu quá cấp cho phép (tối đa ${levels - 1} dấu -).`;
    } else if (depth > stack.length) {
      levelError = 'Chưa có cấp ngay trên: thêm dòng cha, hoặc bớt dấu -.';
    }
    const above = levelError || depth === 0 ? null : stack[depth - 1];
    const range = resolve(readFields(fields, today));
    const nameError = !name
      ? 'Thiếu tiêu đề.'
      : name.length > MAX_NAME_LENGTH
        ? `Tiêu đề dài quá ${MAX_NAME_LENGTH} ký tự.`
        : null;

    rows.push({
      line: index + 1,
      depth,
      type: levelError ? null : TYPES[top + depth],
      parent: above,
      name,
      ...(range.start && { start: range.start }),
      ...(range.end && { end: range.end }),
      rolled: null,
      error: levelError ?? (tabbed ? 'Dòng có ký tự Tab: ngăn các phần bằng dấu phẩy.' : (nameError ?? range.error)),
    });
    // Chỉ dòng đúng cấp mới làm cha được.
    if (!levelError) stack.splice(depth, stack.length, rows.length - 1);
  });

  rollUp(rows);
  const problem =
    rows.length > MAX_BULK_LINES ? `Mỗi lần thêm tối đa ${MAX_BULK_LINES} dòng, đang có ${rows.length}.` : null;
  return { rows, problem };
}
