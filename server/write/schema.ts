import { z } from 'zod';
import {
  MAX_ASSIGNEE_LENGTH,
  MAX_CHANGES,
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  type Change,
  type NewBatch,
  type NewItem,
} from '../../src/modules/projects/domain/changes';
import { MAX_BULK_LINES } from '../../src/modules/projects/domain/bulk';
import { CODE_PATTERNS } from '../../src/modules/projects/domain/identity';
import { STATUSES } from '../../src/modules/projects/domain/types';
import { isDate, isFilledName, isItemId } from '../../src/modules/projects/domain/validate';

const id = z.string().refine(isItemId);
const date = z.string().refine(isDate);
/** PostgreSQL không lưu được ký tự NUL. */
const text = (max: number) => z.string().max(max).refine((value) => !value.includes('\u0000'));
const name = text(MAX_NAME_LENGTH).refine(isFilledName);

/** Cột `sort_order` là số nguyên 32 bit. */
const rank = z.int().min(0).max(2147483647);

const fields = z
  .strictObject({
    name: name.optional(),
    description: text(MAX_DESCRIPTION_LENGTH).optional(),
    assignee: text(MAX_ASSIGNEE_LENGTH).optional(),
    predecessorId: id.nullable().optional(),
    status: z.enum(STATUSES as [string, ...string[]]).optional(),
    urgent: z.boolean().optional(),
    progress: z.int().min(0).max(100).optional(),
    // `null`: xóa ngày.
    start: date.nullable().optional(),
    end: date.nullable().optional(),
    rank: rank.optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

const changeSet = z.strictObject({
  changes: z
    .array(
      z.discriminatedUnion('op', [
        z.strictObject({ op: z.literal('patch'), id, fields }),
        z.strictObject({ op: z.literal('move'), id, parentId: id }),
        z.strictObject({ op: z.literal('delete'), id }),
        z.strictObject({ op: z.literal('create'), id, parentId: id, name, rank }),
      ]),
    )
    .min(1)
    .max(MAX_CHANGES),
});

/** Đủ hai ngày thì ngày kết thúc không trước ngày bắt đầu. */
const inOrder = (value: { start?: string | null; end?: string | null }) =>
  !value.start || !value.end || value.start <= value.end;

const newItem = z
  .strictObject({
    id,
    parentId: id.nullable(),
    name,
    description: text(MAX_DESCRIPTION_LENGTH),
    start: date.nullish(),
    end: date.nullish(),
    status: z.enum(STATUSES as [string, ...string[]]),
    urgent: z.boolean(),
    // Cấp suy ra từ cha nên ở đây nhận quy tắc rộng hơn (Project); không có cha là Space.
    code: z.string().regex(CODE_PATTERNS.project).optional(),
  })
  .refine(inOrder)
  .refine((value) => value.parentId !== null || value.code === undefined || CODE_PATTERNS.space.test(value.code));

/** Kiểm tra thân `POST /api/items`. Sai dạng thì trả `null`. */
export function parseNewItem(body: unknown): NewItem | null {
  const parsed = newItem.safeParse(body);
  return parsed.success ? (parsed.data as NewItem) : null;
}

const newBatch = z.strictObject({
  parentId: id,
  items: z
    .array(
      z
        .strictObject({ id, parent: z.int().min(0).nullable(), name, start: date.nullish(), end: date.nullish() })
        .refine(inOrder),
    )
    .min(1)
    .max(MAX_BULK_LINES)
    // Cha đứng trước con nên không thể có vòng; mã không lặp.
    .refine((list) => list.every((item, index) => item.parent === null || item.parent < index))
    .refine((list) => new Set(list.map((item) => item.id)).size === list.length),
});

/** Kiểm tra thân `POST /api/items/batch`. Sai dạng thì trả `null`. */
export function parseNewBatch(body: unknown): NewBatch | null {
  const parsed = newBatch.safeParse(body);
  // Ngày nhận cả `null` (như `parseNewItem`); `create.ts` coi `null` và thiếu là một.
  return parsed.success ? (parsed.data as NewBatch) : null;
}

/** Kiểm tra thân `POST /api/changes`. Sai dạng thì trả `null`. */
export function parseChangeSet(body: unknown): Change[] | null {
  const parsed = changeSet.safeParse(body);
  return parsed.success ? (parsed.data.changes as Change[]) : null;
}
