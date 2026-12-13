import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { createApp } from '../app';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { signedIn, TEST_ORIGIN } from '../test/session';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => 'local' });
let me: Awaited<ReturnType<typeof signedIn>>;

const T1 = 's1-p1-e1-t1';

beforeAll(() => runMigrations(db));
beforeEach(async () => {
  await sql`truncate auth_app.users cascade`;
  await seedDatabase(db, createSeed(), { reset: true });
  me = await signedIn(db);
});
afterAll(async () => {
  await sql`truncate auth_app.users cascade`;
  await connection.close();
});

const req = (method: string, path: string, headers: Record<string, string> = me) => app.request(path, { method, headers });
const put = (id: string) => req('PUT', `/api/today/${id}`);
const marked = async () => ((await (await req('GET', '/api/today')).json()) as { itemIds: string[] }).itemIds;
const count = async () => (await sql`select count(*)::int as n from today_marks`)[0].n as number;

describe('API Today', () => {
  it('đánh dấu, gửi lại không trùng, bỏ dấu', async () => {
    expect((await put(T1)).status).toBe(204);
    expect((await put(T1)).status).toBe(204);
    expect((await put('s2')).status).toBe(204);
    expect((await marked()).sort()).toEqual([T1, 's2'].sort());
    expect((await req('DELETE', `/api/today/${T1}`)).status).toBe(204);
    expect(await marked()).toEqual(['s2']);
  });

  it('mỗi người một danh sách; người chỉ xem đánh dấu được mục mình thấy', async () => {
    await put('s2');
    const [{ id: userId }] = await sql`select id from auth_app.users`;
    await sql`update auth_app.users set role = 'viewer'`;
    await sql`insert into auth_app.grants (user_id, item_id) values (${userId}, 's1-p1')`;
    // Mục ngoài phạm vi: không ghi được, dấu cũ không trả về.
    expect((await put('s2-p1')).status).toBe(409);
    expect(await marked()).toEqual([]);
    expect((await put(T1)).status).toBe(204);
    expect(await marked()).toEqual([T1]);
    // Dấu của người khác không lẫn vào.
    await sql`insert into auth_app.users (username, password_hash) values ('nguoi-khac', 'x')`;
    await sql`insert into today_marks (user_id, item_id) select id, 's1-p1' from auth_app.users where username = 'nguoi-khac'`;
    expect(await marked()).toEqual([T1]);
  });

  it('mã sai thì 400, mục không có thì 409, chưa đăng nhập thì 401, trang lạ không ghi được', async () => {
    expect((await put('A_B')).status).toBe(400);
    expect((await put('khong-co')).status).toBe(409);
    expect((await req('GET', '/api/today', {})).status).toBe(401);
    expect((await req('PUT', `/api/today/${T1}`, { ...me, origin: 'https://example.com' })).status).toBe(403);
    expect(await count()).toBe(0);
  });

  it('tối đa 200 dấu mỗi người; xóa mục thì dấu mất theo', async () => {
    await sql`insert into today_marks (user_id, item_id) select u.id, i.id from auth_app.users u, (select id from items where id <> 's2' order by id limit 200) i`;
    expect((await put('s2')).status).toBe(409);
    await sql`delete from items where id = (select m.item_id from today_marks m join items i on i.id = m.item_id where i.type = 'subtask' limit 1)`;
    expect(await count()).toBe(199);
  });
});
