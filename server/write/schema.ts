import { z } from 'zod';
import {
  MAX_CHANGES,
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  type Change,
  type NewItem,
} from '../../src/modules/projects/domain/changes';
import { CODE_PATTERN } from '../../src/modules/projects/domain/identity';
import { STATUSES } from '../../src/modules/projects/domain/types';
import { isDate, isItemId } from '../../src/modules/projects/domain/validate';

const id = z.string().refine(isItemId);
const date = z.string().refine(isDate);
/** PostgreSQL không lưu được ký tự NUL. */
const text = (max: number) => z.string().max(max).refine((value) => !value.includes('\u0000'));

const fields = z
  .strictObject({
    name: text(MAX_NAME_LENGTH).optional(),
    description: text(MAX_DESCRIPTION_LENGTH).optional(),
    status: z.enum(STATUSES as [string, ...string[]]).optional(),
    urgent: z.boolean().optional(),
    start: date.optional(),
    end: date.optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

const changeSet = z.strictObject({
  changes: z
    .array(
      z.discriminatedUnion('op', [
        z.strictObject({ op: z.literal('patch'), id, fields }),
        z.strictObject({ op: z.literal('move'), id, parentId: id }),
        z.strictObject({ op: z.literal('delete'), id }),
      ]),
    )
    .min(1)
    .max(MAX_CHANGES),
});

const newItem = z
  .strictObject({
    id,
    parentId: id,
    name: text(MAX_NAME_LENGTH).refine((value) => value.trim().length > 0),
    description: text(MAX_DESCRIPTION_LENGTH),
    start: date,
    end: date,
    status: z.enum(STATUSES as [string, ...string[]]),
    urgent: z.boolean(),
    code: z.string().regex(CODE_PATTERN).optional(),
  })
  .refine((value) => value.start <= value.end);

/** Kiểm tra thân `POST /api/items`. Sai dạng thì trả `null`. */
export function parseNewItem(body: unknown): NewItem | null {
  const parsed = newItem.safeParse(body);
  return parsed.success ? (parsed.data as NewItem) : null;
}

/** Kiểm tra thân `POST /api/changes`. Sai dạng thì trả `null`. */
export function parseChangeSet(body: unknown): Change[] | null {
  const parsed = changeSet.safeParse(body);
  return parsed.success ? (parsed.data.changes as Change[]) : null;
}
