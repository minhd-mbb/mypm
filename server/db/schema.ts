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
  pgSchema,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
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
    /** % hoàn thành của mục không có con. */
    progress: integer('progress').notNull().default(0),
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
    check('items_progress_check', sql`${table.progress} between 0 and 100`),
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

/** Bảng đăng nhập nằm trong schema riêng. */
export const authApp = pgSchema('auth_app');

const moment = (name: string) => timestamp(name, { withTimezone: true }).notNull();

export const users = authApp.table(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Lưu chữ thường. */
    username: text('username').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    /** Không ràng buộc danh sách giá trị: sau này có thêm cấp user. */
    role: text('role').notNull().default('superadmin'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: moment('created_at').defaultNow(),
    updatedAt: moment('updated_at').defaultNow(),
  },
  (table) => [
    check(
      'users_username_check',
      sql`char_length(${table.username}) between 3 and 64 and ${table.username} = lower(${table.username})`,
    ),
  ],
);

export const sessions = authApp.table(
  'sessions',
  {
    /** SHA-256 của token; token gốc chỉ nằm trong cookie. */
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: moment('created_at').defaultNow(),
    lastSeenAt: moment('last_seen_at').defaultNow(),
    expiresAt: moment('expires_at'),
  },
  (table) => [index('sessions_user_index').on(table.userId)],
);

export const loginAttempts = authApp.table(
  'login_attempts',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
    username: text('username').notNull(),
    ip: text('ip').notNull(),
    success: boolean('success').notNull().default(false),
    attemptedAt: moment('attempted_at').defaultNow(),
  },
  (table) => [
    index('login_attempts_user_ip_index').on(table.username, table.ip, table.attemptedAt),
    index('login_attempts_ip_index').on(table.ip, table.attemptedAt),
  ],
);

/** Feedback giai đoạn beta, mỗi người một bản. Tính năng tạm, sẽ gỡ. */
export const feedback = authApp.table(
  'feedback',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    updatedAt: moment('updated_at').defaultNow(),
  },
  (table) => [check('feedback_content_check', sql`char_length(${table.content}) <= 20000`)],
);

export type ItemRow = typeof items.$inferInsert;
