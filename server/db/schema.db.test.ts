import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { createDb } from './client';
import { requireTestDatabaseUrl } from './guard';
import { rollbackLast, runMigrations } from './migrate';
import { itemToRow } from './rows';
import { items as itemsTable } from './schema';
import { seedDatabase } from './seed';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const seed = createSeed();

const tableExists = async () => {
  const [row] = await sql`select to_regclass('public.items') is not null as found`;
  return row.found as boolean;
};
const countItems = async () => (await sql`select count(*)::int as n from items`)[0].n as number;
/** Một hàng hợp lệ chưa dùng khóa nào của dữ liệu mẫu. */
const row = (patch: Partial<typeof itemsTable.$inferInsert> = {}) => ({
  ...itemToRow(seed['s1-p1-e1-t1-u1'], 999),
  uid: 100000,
  id: 'thu-1',
  no: 99,
  ...patch,
});
const insert = (patch: Partial<typeof itemsTable.$inferInsert>) => db.insert(itemsTable).values(row(patch));
/** Mã lỗi của PostgreSQL, dù thư viện bọc lỗi gốc hay không. */
const pgCode = (run: PromiseLike<unknown>) =>
  Promise.resolve(run).then(
    () => 'không lỗi',
    (error: { code?: string; cause?: { code?: string } }) => error.code ?? error.cause?.code,
  );

const CHECK_VIOLATION = '23514';
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

beforeAll(async () => {
  // Bảng của auth_app trỏ tới items nên bỏ schema trước.
  await sql`drop schema if exists auth_app cascade`;
  await sql`drop table if exists notes, note_folders, mindmaps, recurring_marks, recurring_tasks, checkins, holidays, today_marks, items, retired_codes`;
  await sql`drop schema if exists drizzle cascade`;
  await runMigrations(db);
});
afterAll(() => connection.close());

describe('migration', () => {
  it('lên, xuống, rồi lên lại được', async () => {
    expect(await tableExists()).toBe(true);
    // Hoàn lại từng migration, mới nhất trước.
    expect(await rollbackLast(sql)).toBe('0020_user_modules');
    expect(await rollbackLast(sql)).toBe('0019_notes');
    expect(await rollbackLast(sql)).toBe('0018_mindmaps');
    expect(await rollbackLast(sql)).toBe('0017_item_predecessor');
    expect(await rollbackLast(sql)).toBe('0016_today_order_description');
    expect(await rollbackLast(sql)).toBe('0015_today_marks');
    expect(await rollbackLast(sql)).toBe('0014_holidays');
    // Hoàn lại 0013: mục thiếu ngày được điền trước khi bắt buộc lại.
    await sql`insert into items (id, type, parent_id, sort_order, name, code, status) values ('s-trong', 'space', null, 1, 'Trống', 'TRONG', 'todo')`;
    await sql`update items set end_date = '2026-01-05' where id = 's-trong'`;
    expect(await rollbackLast(sql)).toBe('0013_optional_dates');
    const [filled] = await sql`select start_date::text as start_date from items where id = 's-trong'`;
    expect(filled.start_date).toBe('2026-01-05');
    await sql`delete from items where id = 's-trong'`;
    await sql`delete from retired_codes`;
    expect(await rollbackLast(sql)).toBe('0012_recurring_item');
    expect(await rollbackLast(sql)).toBe('0011_users_grants');
    expect(await rollbackLast(sql)).toBe('0010_captcha_revoke');
    expect(await rollbackLast(sql)).toBe('0009_revoke_new_tables');
    expect(await rollbackLast(sql)).toBe('0008_recurring');
    expect((await sql`select to_regclass('public.recurring_tasks') is null as gone`)[0].gone).toBe(true);
    expect(await rollbackLast(sql)).toBe('0007_checkins');
    expect((await sql`select to_regclass('public.checkins') is null as gone`)[0].gone).toBe(true);
    expect(await rollbackLast(sql)).toBe('0006_assignee_project_key');
    expect(await rollbackLast(sql)).toBe('0005_item_progress');
    expect(await rollbackLast(sql)).toBe('0004_feedback');
    expect((await sql`select to_regclass('auth_app.feedback') is null as gone`)[0].gone).toBe(true);
    expect(await rollbackLast(sql)).toBe('0003_revoke_api_roles');
    expect(await rollbackLast(sql)).toBe('0002_auth');
    expect((await sql`select to_regnamespace('auth_app') is null as gone`)[0].gone).toBe(true);
    expect(await rollbackLast(sql)).toBe('0001_retired_codes');
    expect(await tableExists()).toBe(true);
    expect(await rollbackLast(sql)).toBe('0000_init');
    expect(await tableExists()).toBe(false);
    await runMigrations(db);
    expect(await tableExists()).toBe(true);
    // pgcrypto dùng được trong schema extensions.
    const [hashed] = await sql`select extensions.crypt('x', extensions.gen_salt('bf', 4)) as h`;
    expect(String(hashed.h).startsWith('$2a$04$')).toBe(true);
  });

  it('chạy lại khi đã mới nhất thì không đổi gì', async () => {
    await runMigrations(db);
    expect(await tableExists()).toBe(true);
  });
});

describe('thu hồi quyền của role API công khai', () => {
  const file = () => readFileSync(new URL('../migrations/0003_revoke_api_roles.sql', import.meta.url), 'utf8');
  const canRead = (tx: typeof sql, table: string) =>
    tx`select has_table_privilege(current_user, ${table}, 'select') as ok`.then((rows) => rows[0].ok as boolean);

  it('nhắm đúng hai role của Supabase', () => {
    expect(file()).toContain("ARRAY['anon', 'authenticated']");
  });

  it('lệnh thu hồi có hiệu lực trên các bảng dự án', async () => {
    // Database test không có hai role đó nên thử trên chính role đang nối, rồi hủy transaction.
    const script = file().replace("ARRAY['anon', 'authenticated']", 'ARRAY[current_user::text]');
    const seen: boolean[] = [];
    await sql
      .begin(async (tx) => {
        const run = tx as unknown as typeof sql;
        seen.push(await canRead(run, 'public.items'));
        await run.unsafe(script).simple();
        seen.push(await canRead(run, 'public.items'), await canRead(run, 'public.retired_codes'));
        throw new Error('hủy');
      })
      .catch((error: Error) => {
        if (error.message !== 'hủy') throw error;
      });
    expect(seen).toEqual([true, false, false]);
  });
});

describe('thu hồi quyền trên các bảng thêm sau (0009)', () => {
  const file = () => readFileSync(new URL('../migrations/0009_revoke_new_tables.sql', import.meta.url), 'utf8');
  const tables = ['public.checkins', 'public.recurring_tasks', 'public.recurring_marks'];

  it('nhắm đúng hai role của Supabase và nêu từng bảng, sequence', () => {
    expect(file()).toContain("ARRAY['anon', 'authenticated']");
    for (const name of [...tables, 'public.checkins_id_seq']) expect(file()).toContain(name);
  });

  it('có hiệu lực: bảng đang được cấp quyền thì sau khi chạy không còn', async () => {
    // Database test không có role của Supabase: thử trên PUBLIC (cấp trước, thu hồi sau), rồi hủy transaction.
    const script = file()
      .replace("ARRAY['anon', 'authenticated']", "ARRAY['public']")
      .replace('IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN', 'IF true THEN');
    const seen: boolean[] = [];
    await sql
      .begin(async (tx) => {
        const run = tx as unknown as typeof sql;
        const reads = async () => {
          for (const table of tables) {
            const [row] = await run`select has_table_privilege('public', ${table}, 'select') as ok`;
            seen.push(row.ok as boolean);
          }
          const [seq] = await run`select has_sequence_privilege('public', 'public.checkins_id_seq', 'usage') as ok`;
          seen.push(seq.ok as boolean);
        };
        await run.unsafe('grant select on public.checkins, public.recurring_tasks, public.recurring_marks to public');
        await run.unsafe('grant usage on sequence public.checkins_id_seq to public');
        await reads();
        await run.unsafe(script).simple();
        await reads();
        throw new Error('hủy');
      })
      .catch((error: Error) => {
        if (error.message !== 'hủy') throw error;
      });
    expect(seen).toEqual([true, true, true, true, false, false, false, false]);
  });
});

describe('bảng tạo sau cũng không cấp quyền cho role công khai', () => {
  it('thu hồi quyền mặc định của schema public', async () => {
    // Dùng PUBLIC thay cho role của Supabase: cấp quyền mặc định như Supabase rồi chạy migration.
    const script = readFileSync(new URL('../migrations/0003_revoke_api_roles.sql', import.meta.url), 'utf8')
      .replace("ARRAY['anon', 'authenticated']", "ARRAY['public']")
      .replace('IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN', 'IF true THEN');
    const seen: boolean[] = [];
    await sql
      .begin(async (tx) => {
        const run = tx as unknown as typeof sql;
        const canRead = async (table: string) => {
          await run.unsafe(`create table public.${table} (id int)`);
          const [row] = await run`select has_table_privilege('public', ${`public.${table}`}, 'select') as ok`;
          seen.push(row.ok as boolean);
        };
        await run`alter default privileges in schema public grant select on tables to public`;
        await canRead('thu_truoc');
        await run.unsafe(script).simple();
        await canRead('thu_sau');
        throw new Error('hủy');
      })
      .catch((error: Error) => {
        if (error.message !== 'hủy') throw error;
      });
    expect(seen).toEqual([true, false]);
  });
});

describe('seed', () => {
  beforeEach(async () => {
    await seedDatabase(db, seed, { reset: true });
  });

  it('nạp đủ 318 mục', async () => {
    expect(await countItems()).toBe(318);
  });

  it('từ chối database đã có dữ liệu khi không yêu cầu xóa, giữ nguyên dữ liệu', async () => {
    await sql`update items set name = 'Đã sửa' where id = 's1'`;
    await expect(seedDatabase(db, seed, { reset: false })).rejects.toThrow('đã có dữ liệu');
    expect((await sql`select name from items where id = 's1'`)[0].name).toBe('Đã sửa');
  });

  it('mục đã xóa hết nhưng còn key đã bỏ: không nạp, không xóa danh sách key', async () => {
    await sql`delete from items`;
    await sql`insert into retired_codes (code) values ('DABO')`;
    await expect(seedDatabase(db, seed, { reset: false })).rejects.toThrow('đã có dữ liệu');
    expect((await sql`select code from retired_codes`).map((r) => r.code)).toEqual(['DABO']);
    expect(await countItems()).toBe(0);
  });

  it('database trống thì nạp được không cần --reset', async () => {
    await sql`delete from items`;
    await sql`delete from retired_codes`;
    expect(await seedDatabase(db, seed, { reset: false })).toBe(318);
  });

  it('ID cấp tiếp theo lớn hơn ID lớn nhất đã nạp', async () => {
    const [added] = await sql`
      insert into items (id, type, name, start_date, end_date, status, sort_order)
      values ('thu-space', 'space', 'Thử', '2026-09-01', '2026-09-02', 'todo', 1000)
      returning uid::int as uid`;
    expect(added.uid).toBe(319);
  });
});

describe('ràng buộc', () => {
  beforeEach(async () => {
    await seedDatabase(db, seed, { reset: true });
  });

  it('hàng hợp lệ được nhận', async () => {
    await insert({});
    expect(await countItems()).toBe(319);
  });

  it.each([
    ['ngày kết thúc trước ngày bắt đầu', { startDate: '2026-09-05', endDate: '2026-09-04' }],
    ['trạng thái lạ', { status: 'xong' }],
    ['loại lạ', { type: 'viec' }],
    ['code sai dạng', { code: 'abc1' }],
    ['số không dương', { no: 0 }],
    ['assignee quá 100 ký tự', { assignee: 'a'.repeat(101) }],
    ['Project key 13 ký tự', { type: 'project', parentId: 's1', code: 'ABCDEF1234567' }],
    ['Space key có số', { type: 'space', parentId: null, code: 'AB1' }],
    ['Space key 9 ký tự', { type: 'space', parentId: null, code: 'ABCDEFGHI' }],
    ['mục không phải Space mà không có cha', { parentId: null }],
  ])('từ chối %s', async (_, patch) => {
    expect(await pgCode(insert(patch))).toBe(CHECK_VIOLATION);
  });

  it('Project key gồm chữ số, tới 12 ký tự; assignee tới 100 ký tự', async () => {
    await insert({ type: 'project', parentId: 's1', code: 'A1B2C3D4E5F6', assignee: 'a'.repeat(100) });
    expect(await countItems()).toBe(319);
  });

  it('đã có key theo quy tắc mới thì không hoàn lại được, dữ liệu giữ nguyên', async () => {
    await insert({ type: 'project', parentId: 's1', code: 'MOI2', assignee: 'An' });
    expect(await rollbackLast(sql)).toBe('0020_user_modules');
    expect(await rollbackLast(sql)).toBe('0019_notes');
    expect(await rollbackLast(sql)).toBe('0018_mindmaps');
    expect(await rollbackLast(sql)).toBe('0017_item_predecessor');
    expect(await rollbackLast(sql)).toBe('0016_today_order_description');
    expect(await rollbackLast(sql)).toBe('0015_today_marks');
    expect(await rollbackLast(sql)).toBe('0014_holidays');
    expect(await rollbackLast(sql)).toBe('0013_optional_dates');
    expect(await rollbackLast(sql)).toBe('0012_recurring_item');
    expect(await rollbackLast(sql)).toBe('0011_users_grants');
    expect(await rollbackLast(sql)).toBe('0010_captcha_revoke');
    expect(await rollbackLast(sql)).toBe('0009_revoke_new_tables');
    expect(await rollbackLast(sql)).toBe('0008_recurring');
    expect(await rollbackLast(sql)).toBe('0007_checkins');
    expect(await pgCode(rollbackLast(sql))).toBe(CHECK_VIOLATION);
    expect((await sql`select code, assignee from items where id = 'thu-1'`)[0]).toEqual({ code: 'MOI2', assignee: 'An' });
    await runMigrations(db);
  });

  it.each([
    ['ID trùng', { uid: 1 }],
    ['mã chuỗi trùng', { id: 's1' }],
    ['code trùng', { code: 'CONGKH' }],
    ['số trùng dưới cùng cha', { no: 1 }],
  ])('từ chối %s', async (_, patch) => {
    expect(await pgCode(insert(patch))).toBe(UNIQUE_VIOLATION);
  });

  it('từ chối cha không tồn tại', async () => {
    expect(await pgCode(insert({ parentId: 'khong-co' }))).toBe(FOREIGN_KEY_VIOLATION);
  });
});

describe('bảng checkins', () => {
  const LEAF = 's1-p1-e1-t1-u1';
  let userId: string;
  const add = (patch: { item?: string; user?: string; note?: string } = {}) =>
    sql`insert into checkins (item_id, user_id, note) values (${patch.item ?? LEAF}, ${patch.user ?? userId}, ${patch.note ?? ''})`;
  const total = async () => (await sql`select count(*)::int as n from checkins`)[0].n as number;

  beforeEach(async () => {
    await seedDatabase(db, seed, { reset: true });
    await sql`truncate auth_app.users cascade`;
    [{ id: userId }] = await sql`insert into auth_app.users (username, password_hash) values ('ck-user', 'x') returning id`;
  });

  it('nhận dòng hợp lệ, giờ do database đặt', async () => {
    await add({ note: 'Làm xong phần A' });
    const [row] = await sql`select note, now() - checked_at < interval '1 minute' as fresh from checkins`;
    expect(row).toEqual({ note: 'Làm xong phần A', fresh: true });
  });

  it('ghi chú dài đúng 500 ký tự được, 501 thì không', async () => {
    await add({ note: 'a'.repeat(500) });
    expect(await pgCode(add({ note: 'a'.repeat(501) }))).toBe(CHECK_VIOLATION);
  });

  it.each([
    ['mục không có thật', { item: 'khong-co' }],
    ['người dùng không có thật', { user: '00000000-0000-4000-8000-000000000000' }],
  ])('từ chối %s', async (_, patch) => {
    expect(await pgCode(add(patch))).toBe(FOREIGN_KEY_VIOLATION);
  });

  it('xóa mục thì xóa theo check-in của mục đó, check-in của mục khác còn', async () => {
    await add();
    await add({ item: 's1-p1-e1-t1-u2' });
    await sql`delete from items where id = ${LEAF}`;
    expect(await total()).toBe(1);
  });

  it('xóa cả nhánh thì xóa theo check-in của cấp dưới', async () => {
    await add();
    await sql`delete from items where id like 's1-p1-e1-t1-u%'`;
    expect(await total()).toBe(0);
  });

  it('xóa người dùng thì xóa theo check-in của họ', async () => {
    await add();
    await sql`delete from auth_app.users where id = ${userId}`;
    expect(await total()).toBe(0);
  });

  it('có hai chỉ mục phục vụ thống kê theo mục và theo người dùng', async () => {
    const names = (await sql`select indexname from pg_indexes where tablename = 'checkins'`).map((r) => r.indexname);
    expect(names).toEqual(expect.arrayContaining(['checkins_item_time_index', 'checkins_user_time_index']));
  });
});

describe('bảng recurring_tasks, recurring_marks', () => {
  let userId: string;
  const task = (patch: Record<string, unknown> = {}) => ({
    id: 'viec-1',
    user_id: userId,
    name: 'Báo cáo tuần',
    abbr: 'BCT',
    status: 'todo',
    assignee: '',
    description: '',
    unit: 'week',
    every: 1,
    month_mode: 'date',
    weekday: 3,
    nth: 1,
    start_date: '2026-12-02',
    end_date: null,
    ...patch,
  });
  const add = (patch: Record<string, unknown> = {}) => sql`insert into recurring_tasks ${sql(task(patch))}`;
  const mark = (taskId: string, date = '2026-12-09') => sql`insert into recurring_marks (task_id, on_date) values (${taskId}, ${date})`;
  const count = async (table: string) => (await sql`select count(*)::int as n from ${sql(table)}`)[0].n as number;

  beforeEach(async () => {
    await sql`truncate auth_app.users cascade`;
    [{ id: userId }] = await sql`insert into auth_app.users (username, password_hash) values ('rc-user', 'x') returning id`;
  });

  it('nhận hàng hợp lệ, có và không có ngày kết thúc; thời điểm tạo tự đặt', async () => {
    await add();
    await add({ id: 'viec-2', end_date: '2027-01-01' });
    expect(await count('recurring_tasks')).toBe(2);
    const [row] = await sql`select now() - created_at < interval '1 minute' as fresh from recurring_tasks limit 1`;
    expect(row.fresh).toBe(true);
  });

  it.each([
    ['tên trống', { name: '' }],
    ['tên 201 ký tự', { name: 'a'.repeat(201) }],
    ['viết tắt rỗng', { abbr: '' }],
    ['viết tắt 8 ký tự', { abbr: 'ABCDEFGH' }],
    ['trạng thái lạ', { status: 'xong' }],
    ['assignee 101 ký tự', { assignee: 'a'.repeat(101) }],
    ['mô tả 10001 ký tự', { description: 'a'.repeat(10001) }],
    ['every 0', { every: 0 }],
    ['every 366', { every: 366 }],
    ['unit lạ', { unit: 'hour' }],
    ['month_mode lạ', { month_mode: 'sometimes' }],
    ['weekday 7', { weekday: 7 }],
    ['weekday -1', { weekday: -1 }],
    ['nth 0', { nth: 0 }],
    ['nth 6', { nth: 6 }],
    ['kết thúc trước bắt đầu', { end_date: '2026-12-01' }],
  ])('từ chối %s', async (_, patch) => {
    expect(await pgCode(add(patch))).toBe(CHECK_VIOLATION);
  });

  it('từ chối người dùng không có thật và mã trùng', async () => {
    expect(await pgCode(add({ user_id: '00000000-0000-4000-8000-000000000000' }))).toBe(FOREIGN_KEY_VIOLATION);
    await add();
    expect(await pgCode(add())).toBe(UNIQUE_VIOLATION);
  });

  it('xóa người dùng thì xóa theo việc và dấu của họ', async () => {
    await add();
    await mark('viec-1');
    await sql`delete from auth_app.users where id = ${userId}`;
    expect(await count('recurring_tasks')).toBe(0);
    expect(await count('recurring_marks')).toBe(0);
  });

  it('dấu: khóa chính (việc, ngày) chặn trùng; việc không có thật bị từ chối', async () => {
    await add();
    await mark('viec-1');
    await mark('viec-1', '2026-12-16');
    expect(await pgCode(mark('viec-1'))).toBe(UNIQUE_VIOLATION);
    expect(await pgCode(mark('khong-co'))).toBe(FOREIGN_KEY_VIOLATION);
    expect(await count('recurring_marks')).toBe(2);
  });

  it('xóa việc thì xóa theo dấu của việc đó, dấu của việc khác còn', async () => {
    await add();
    await add({ id: 'viec-2' });
    await mark('viec-1');
    await mark('viec-2');
    await sql`delete from recurring_tasks where id = 'viec-1'`;
    expect(await count('recurring_marks')).toBe(1);
  });

  it('dấu có giờ đánh dấu do database đặt', async () => {
    await add();
    await mark('viec-1');
    const [row] = await sql`select now() - marked_at < interval '1 minute' as fresh from recurring_marks`;
    expect(row.fresh).toBe(true);
  });
});
