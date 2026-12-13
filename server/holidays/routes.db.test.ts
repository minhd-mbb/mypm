import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { signedIn, TEST_ORIGIN } from '../test/session';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => 'local' });
let me: Awaited<ReturnType<typeof signedIn>>;

beforeAll(() => runMigrations(db));
beforeEach(async () => {
  await sql`truncate auth_app.users cascade`;
  await sql`truncate holidays`;
  me = await signedIn(db);
});
afterAll(async () => {
  await sql`truncate auth_app.users cascade`;
  await sql`truncate holidays`;
  await connection.close();
});

const req = (method: string, path: string, body?: unknown, headers: Record<string, string> = me) =>
  app.request(path, {
    method,
    headers: { ...headers, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const add = (from: string, to: string, name = 'Tết') => req('POST', '/api/holidays', { from, to, name });
const list = async () => ((await (await req('GET', '/api/holidays')).json()) as { holidays: unknown[] }).holidays;
const setRole = (role: string) => sql`update auth_app.users set role = ${role}`;

describe('API ngày lễ', () => {
  it('thêm theo khoảng, đọc theo thứ tự ngày, trùng ngày thì đổi tên, xóa từng ngày', async () => {
    expect((await add('2027-02-06', '2027-02-08')).status).toBe(200);
    expect((await add('2027-01-01', '2027-01-01', '  Tết Dương lịch  ')).status).toBe(200);
    expect((await add('2027-02-06', '2027-02-06', 'Mùng 1')).status).toBe(200);
    expect(await list()).toEqual([
      { date: '2027-01-01', name: 'Tết Dương lịch' },
      { date: '2027-02-06', name: 'Mùng 1' },
      { date: '2027-02-07', name: 'Tết' },
      { date: '2027-02-08', name: 'Tết' },
    ]);
    expect((await req('DELETE', '/api/holidays/2027-02-07')).status).toBe(204);
    expect(await list()).toHaveLength(3);
  });

  it('dữ liệu sai thì 400, không ghi gì', async () => {
    for (const [from, to, name] of [
      ['2027-02-30', '2027-03-01', 'x'],
      ['2027-03-02', '2027-03-01', 'x'],
      ['2027-01-01', '2027-03-01', 'x'],
      ['2027-01-01', '2027-01-01', '   '],
      ['2027-01-01', '2027-01-01', 'x'.repeat(101)],
    ]) {
      expect((await add(from, to, name)).status).toBe(400);
    }
    expect((await req('DELETE', '/api/holidays/abc')).status).toBe(400);
    expect(await list()).toEqual([]);
  });

  it('người khác Superadmin chỉ đọc; chưa đăng nhập thì 401; trang lạ không ghi được', async () => {
    await add('2027-01-01', '2027-01-01');
    await setRole('admin');
    expect((await add('2027-05-01', '2027-05-01')).status).toBe(404);
    expect((await req('DELETE', '/api/holidays/2027-01-01')).status).toBe(404);
    expect(await list()).toHaveLength(1);
    expect((await req('GET', '/api/holidays', undefined, {})).status).toBe(401);
    await setRole('superadmin');
    const foreign = { ...me, origin: 'https://example.com' };
    expect((await req('POST', '/api/holidays', { from: '2027-05-01', to: '2027-05-01', name: 'x' }, foreign)).status).toBe(403);
  });
});
