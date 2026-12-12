import { addDays } from '../../../shared/lib/dates';
import { MAX_ASSIGNEE_LENGTH } from './changes';
import { isValidCode } from './identity';
import { parentTypeOf, STATUSES, TYPES, type Item, type Items } from './types';

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const isItemId = (value: string): boolean => ID_PATTERN.test(value);

/** Tên mục phải có ít nhất một ký tự không phải khoảng trắng. */
export const isFilledName = (name: string): boolean => name.trim() !== '';

export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  // Loại ngày không tồn tại như 2026-02-30.
  return !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && addDays(value, 0) === value;
}

const isOptionalCount = (value: unknown): boolean =>
  value === undefined || (Number.isSafeInteger(value) && (value as number) > 0);

const isOptionalPercent = (value: unknown): boolean =>
  value === undefined || (Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 100);

/** Một mục đúng dạng (chưa xét quan hệ với mục cha). */
export function isItem(value: unknown): value is Item {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    isItemId(item.id) &&
    TYPES.includes(item.type as Item['type']) &&
    (item.parentId === null || typeof item.parentId === 'string') &&
    typeof item.name === 'string' &&
    typeof item.description === 'string' &&
    (item.assignee === undefined ||
      (typeof item.assignee === 'string' && item.assignee.length <= MAX_ASSIGNEE_LENGTH)) &&
    (item.start === undefined || isDate(item.start)) &&
    (item.end === undefined || isDate(item.end)) &&
    !(item.start && item.end && item.start > item.end) &&
    STATUSES.includes(item.status as Item['status']) &&
    (item.urgent === undefined || typeof item.urgent === 'boolean') &&
    (item.frame === undefined || typeof item.frame === 'boolean') &&
    isOptionalPercent(item.progress) &&
    isOptionalCount(item.uid) &&
    isOptionalCount(item.no) &&
    isOptionalCount(item.lastChildNo) &&
    (item.code === undefined || (typeof item.code === 'string' && isValidCode(item.type as Item['type'], item.code)))
  );
}

/** Kiểm tra dữ liệu từ nguồn không tin cậy (localStorage, sau này là file nhập và API). */
export function isItems(value: unknown): value is Items {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.entries(record).every(([key, item]) => {
    if (!isItem(item) || item.id !== key) return false;
    const parentType = parentTypeOf(item.type);
    if (parentType === null) return item.parentId === null;
    if (item.parentId === null || !Object.hasOwn(record, item.parentId)) return false;
    return (record[item.parentId] as { type?: unknown } | null)?.type === parentType;
  });
}
