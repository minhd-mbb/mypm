/** Schema PostgreSQL của MyPM. Đổi file này thì tạo migration mới: `npm run db:generate`. */
import { sql, type SQL } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core';
import { CODE_PATTERN } from '../../src/modules/projects/domain/identity';
import { STATUSES, TYPES } from '../../src/modules/projects/domain/types';

/** Danh sách chuỗi cố định của mã nguồn, viết thẳng vào ràng buộc (không phải dữ liệu người dùng). */
const oneOf = (column: AnyPgColumn, values: readonly string[]): SQL =>
  sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(', '))})`;

export const items = pgTable(
  'items',
  {
    /** ID của object. Sequence chỉ tăng nên ID không bị cấp lại. */
    uid: bigint('uid', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
    /** Mã chuỗi dùng trên URL. */
    id: text('id').notNull().unique(),
    type: text('type').notNull(),
    parentId: text('parent_id').references((): AnyPgColumn => items.id),
    /** Thứ tự giữa các mục con của một cha. */
    sortOrder: integer('sort_order').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    endDate: date('end_date', { mode: 'string' }).notNull(),
    status: text('status').notNull(),
    urgent: boolean('urgent').notNull().default(false),
    code: text('code').unique(),
    no: integer('no'),
    lastChildNo: integer('last_child_no'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('items_parent_no_unique').on(table.parentId, table.no),
    index('items_parent_sort_index').on(table.parentId, table.sortOrder),
    check('items_type_check', oneOf(table.type, TYPES)),
    check('items_status_check', oneOf(table.status, STATUSES)),
    check('items_dates_check', sql`${table.endDate} >= ${table.startDate}`),
    check('items_root_check', sql`(${table.type} = 'space') = (${table.parentId} is null)`),
    check('items_code_check', sql`${table.code} ~ ${sql.raw(`'${CODE_PATTERN.source}'`)}`),
    check('items_no_check', sql`${table.no} > 0 and ${table.lastChildNo} > 0`),
  ],
);

/** Key của Space, Project đã xóa: không cấp lại cho mục khác. */
export const retiredCodes = pgTable('retired_codes', {
  code: text('code').primaryKey(),
});

export type ItemRow = typeof items.$inferInsert;
