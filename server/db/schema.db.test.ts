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
  await sql`drop table if exists items, retired_codes`;
  await sql`drop schema if exists auth_app cascade`;
  await sql`drop schema if exists drizzle cascade`;
  await runMigrations(db);
});
afterAll(() => connection.close());

describe('migration', () => {
  it('lên, xuống, rồi lên lại được', async () => {
    expect(await tableExists()).toBe(true);
    // Hoàn lại từng migration, mới nhất trước.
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
    ['mục không phải Space mà không có cha', { parentId: null }],
  ])('từ chối %s', async (_, patch) => {
    expect(await pgCode(insert(patch))).toBe(CHECK_VIOLATION);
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
