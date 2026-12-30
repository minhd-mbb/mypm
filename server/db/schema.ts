/** Schema PostgreSQL của MyPM. Đổi file này thì tạo migration mới: `npm run db:generate`. */
import { sql, type SQL } from 'drizzle-orm';
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { EMPTY_DOC } from '../../src/modules/notes/domain/content';
import { MAX_FOLDER_NAME, MAX_TITLE } from '../../src/modules/notes/domain/types';
import { ROLES } from '../../src/modules/projects/domain/access';
import {
  MAX_ASSIGNEE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
} from '../../src/modules/projects/domain/changes';
import { MAX_NOTE_LENGTH } from '../../src/modules/projects/domain/checkin';
import { CODE_PATTERNS } from '../../src/modules/projects/domain/identity';
import { MAX_ABBR_LENGTH, MAX_EVERY, MONTH_MODES, UNITS } from '../../src/modules/projects/domain/recurrence';
import { STATUSES, TYPES } from '../../src/modules/projects/domain/types';
import { MODULE_IDS } from '../../src/shared/domain/modules';

/** Danh sách chuỗi cố định của mã nguồn, viết thẳng vào ràng buộc (không phải dữ liệu người dùng). */
const oneOf = (column: AnyPgColumn, values: readonly string[]): SQL =>
  sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(', '))})`;

/** Biểu thức của mã nguồn thành hằng chuỗi trong ràng buộc. */
const matching = (pattern: RegExp): SQL => sql.raw(`'${pattern.source}'`);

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
    assignee: text('assignee').notNull().default(''),
    /** Mục phải xong trước; duy nhất nên mỗi mục chỉ có một mục sau. */
    predecessorId: text('predecessor_id').references((): AnyPgColumn => items.id, { onDelete: 'set null' }),
    startDate: date('start_date', { mode: 'string' }),
    endDate: date('end_date', { mode: 'string' }),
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
    unique('items_predecessor_unique').on(table.predecessorId),
    check('items_predecessor_check', sql`${table.predecessorId} <> ${table.id}`),
    index('items_parent_sort_index').on(table.parentId, table.sortOrder),
    check('items_type_check', oneOf(table.type, TYPES)),
    check('items_status_check', oneOf(table.status, STATUSES)),
    check('items_description_check', sql`char_length(${table.description}) <= ${sql.raw(String(MAX_DESCRIPTION_LENGTH))}`),
    check('items_assignee_check', sql`char_length(${table.assignee}) <= ${sql.raw(String(MAX_ASSIGNEE_LENGTH))}`),
    check('items_progress_check', sql`${table.progress} between 0 and 100`),
    check('items_dates_check', sql`${table.endDate} >= ${table.startDate}`),
    check('items_root_check', sql`(${table.type} = 'space') = (${table.parentId} is null)`),
    check(
      'items_code_check',
      sql`case when ${table.type} = 'project' then ${table.code} ~ ${matching(CODE_PATTERNS.project)} else ${table.code} ~ ${matching(CODE_PATTERNS.space)} end`,
    ),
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
    /** Mặc định cấp thấp nhất: quyền cao hơn phải được ghi rõ. */
    role: text('role').notNull().default('viewer'),
    isActive: boolean('is_active').notNull().default(true),
    /** Chức năng bị tắt; rỗng là dùng được hết. Superadmin không xét cột này. */
    blockedModules: text('blocked_modules').array().notNull().default(sql`'{}'::text[]`),
    createdAt: moment('created_at').defaultNow(),
    updatedAt: moment('updated_at').defaultNow(),
  },
  (table) => [
    check(
      'users_username_check',
      sql`char_length(${table.username}) between 3 and 64 and ${table.username} = lower(${table.username})`,
    ),
    check('users_role_check', oneOf(table.role, ROLES)),
    check(
      'users_blocked_modules_check',
      sql`${table.blockedModules} <@ array[${sql.raw(MODULE_IDS.map((id) => `'${id}'`).join(', '))}]::text[]`,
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
    /** Khác null: phiên bị thu hồi (đổi mật khẩu, khóa tài khoản). Giữ dòng để báo được lý do. */
    revokedReason: text('revoked_reason'),
  },
  (table) => [index('sessions_user_index').on(table.userId)],
);

/** Space, Project được gán cho user (Superadmin không cần). Xóa user hoặc mục thì xóa theo. */
export const grants = authApp.table(
  'grants',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    itemId: text('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.userId, table.itemId] }), index('grants_item_index').on(table.itemId)],
);

/** Mã xác nhận khi đăng nhập; chỉ lưu bản băm của đáp án, xóa ngay khi dùng. */
export const captchas = authApp.table(
  'captchas',
  {
    id: text('id').primaryKey(),
    answerHash: text('answer_hash').notNull(),
    ip: text('ip').notNull(),
    createdAt: moment('created_at').defaultNow(),
    expiresAt: moment('expires_at'),
  },
  (table) => [index('captchas_ip_index').on(table.ip, table.createdAt)],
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

/** Check-in công việc: nhật ký mỗi lần làm một mục. Xóa mục hoặc người dùng thì xóa theo. */
export const checkins = pgTable(
  'checkins',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
    itemId: text('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Giờ do database đặt. */
    checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow(),
    note: text('note').notNull().default(''),
  },
  (table) => [
    index('checkins_item_time_index').on(table.itemId, table.checkedAt),
    index('checkins_user_time_index').on(table.userId, table.checkedAt),
    check('checkins_note_check', sql`char_length(${table.note}) <= ${sql.raw(String(MAX_NOTE_LENGTH))}`),
  ],
);

/** Công việc lặp lại trên Lịch: một dòng cho cả chuỗi, các lần xuất hiện tính từ luật (không lưu từng lần). */
export const recurringTasks = pgTable(
  'recurring_tasks',
  {
    /** Mã do giao diện tạo, như mã của mục, để gửi lại không tạo trùng. */
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    abbr: text('abbr').notNull(),
    status: text('status').notNull(),
    assignee: text('assignee').notNull().default(''),
    description: text('description').notNull().default(''),
    unit: text('unit').notNull(),
    every: integer('every').notNull(),
    monthMode: text('month_mode').notNull(),
    weekday: integer('weekday').notNull(),
    nth: integer('nth').notNull(),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    endDate: date('end_date', { mode: 'string' }),
    /** Space hoặc Project được gán (API kiểm loại); rỗng là việc tạo trước khi có gán. */
    itemId: text('item_id').references(() => items.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('recurring_tasks_user_index').on(table.userId),
    index('recurring_tasks_item_index').on(table.itemId),
    check('recurring_tasks_name_check', sql`char_length(${table.name}) between 1 and ${sql.raw(String(MAX_NAME_LENGTH))} and btrim(${table.name}) <> ''`),
    check('recurring_tasks_abbr_check', sql`char_length(${table.abbr}) between 1 and ${sql.raw(String(MAX_ABBR_LENGTH))}`),
    check('recurring_tasks_status_check', oneOf(table.status, STATUSES)),
    check('recurring_tasks_assignee_check', sql`char_length(${table.assignee}) <= ${sql.raw(String(MAX_ASSIGNEE_LENGTH))}`),
    check('recurring_tasks_description_check', sql`char_length(${table.description}) <= ${sql.raw(String(MAX_DESCRIPTION_LENGTH))}`),
    check('recurring_tasks_unit_check', oneOf(table.unit, UNITS)),
    check('recurring_tasks_every_check', sql`${table.every} between 1 and ${sql.raw(String(MAX_EVERY))}`),
    check('recurring_tasks_month_mode_check', oneOf(table.monthMode, MONTH_MODES)),
    check('recurring_tasks_weekday_check', sql`${table.weekday} between 0 and 6`),
    check('recurring_tasks_nth_check', sql`${table.nth} between 1 and 5`),
    check('recurring_tasks_dates_check', sql`${table.endDate} is null or ${table.endDate} >= ${table.startDate}`),
  ],
);

/** Dấu "đã làm" của một lần xuất hiện (việc, ngày). Xóa việc thì xóa theo. */
export const recurringMarks = pgTable(
  'recurring_marks',
  {
    taskId: text('task_id')
      .notNull()
      .references(() => recurringTasks.id, { onDelete: 'cascade' }),
    onDate: date('on_date', { mode: 'string' }).notNull(),
    /** Giờ do database đặt. */
    markedAt: timestamp('marked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.taskId, table.onDate] })],
);

/** Ngày lễ do Superadmin khai báo. */
export const holidays = pgTable(
  'holidays',
  {
    date: date('date', { mode: 'string' }).primaryKey(),
    name: text('name').notNull(),
  },
  (table) => [check('holidays_name_check', sql`char_length(${table.name}) between 1 and 100`)],
);

/** Việc một người đánh dấu Today. Xóa mục hoặc người dùng thì xóa theo. */
export const todayMarks = pgTable(
  'today_marks',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    itemId: text('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
    markedAt: timestamp('marked_at', { withTimezone: true }).notNull().defaultNow(),
    /** Thứ tự ưu tiên trong view Today, nhỏ đứng trước. */
    position: integer('position').notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.userId, table.itemId] })],
);

/** Bản vẽ Free mindmap của từng người. `nodes`: mảng `MindNode` đã kiểm bằng `parseNodes`. */
export const mindmaps = pgTable(
  'mindmaps',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    nodes: jsonb('nodes').notNull().default([]),
    /** Tăng mỗi lần ghi; bản gửi lên mang version cũ thì bị từ chối. */
    version: integer('version').notNull().default(1),
    createdAt: moment('created_at').defaultNow(),
    updatedAt: moment('updated_at').defaultNow(),
  },
  (table) => [index('mindmaps_user_index').on(table.userId, table.updatedAt)],
);

/** Folder của Notes, riêng từng người. `parentId` trống là ở gốc; số cấp do API kiểm. */
export const noteFolders = pgTable(
  'note_folders',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    parentId: text('parent_id'),
    name: text('name').notNull(),
    createdAt: moment('created_at').defaultNow(),
    updatedAt: moment('updated_at').defaultNow(),
  },
  (table) => [
    unique('note_folders_owner').on(table.id, table.userId),
    // Khóa ghép: không thể đặt folder vào trong folder của người khác.
    foreignKey({ name: 'note_folders_parent', columns: [table.parentId, table.userId], foreignColumns: [table.id, table.userId] }).onDelete(
      'cascade',
    ),
    check('note_folders_name_length', sql`char_length(${table.name}) between 1 and ${sql.raw(String(MAX_FOLDER_NAME))}`),
    index('note_folders_user_index').on(table.userId, table.parentId),
  ],
);

/** Note của từng người. `content`: JSON của trình soạn đã kiểm bằng `parseDoc`, không phải HTML. */
export const notes = pgTable(
  'notes',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    folderId: text('folder_id'),
    title: text('title').notNull().default(''),
    content: jsonb('content').notNull().default(EMPTY_DOC),
    /** Tăng mỗi lần lưu; bản gửi lên mang version cũ thì bị từ chối. Chuyển folder không tăng. */
    version: integer('version').notNull().default(1),
    createdAt: moment('created_at').defaultNow(),
    updatedAt: moment('updated_at').defaultNow(),
  },
  (table) => [
    foreignKey({ name: 'notes_folder', columns: [table.folderId, table.userId], foreignColumns: [noteFolders.id, noteFolders.userId] }).onDelete(
      'cascade',
    ),
    check('notes_title_length', sql`char_length(${table.title}) <= ${sql.raw(String(MAX_TITLE))}`),
    index('notes_folder_index').on(table.userId, table.folderId, table.updatedAt),
  ],
);
