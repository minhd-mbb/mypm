import { readFileSync } from 'node:fs';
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
const order = (itemIds: string[]) =>
  app.request('/api/today/order', { method: 'PUT', headers: { ...me, 'content-type': 'application/json' }, body: JSON.stringify({ itemIds }) });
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

  it('giữ thứ tự ưu tiên đã xếp; dấu mới xuống cuối; mã lạ thì bỏ qua', async () => {
    for (const id of ['s2', T1, 's1-p1']) expect((await put(id)).status).toBe(204);
    expect(await marked()).toEqual(['s2', T1, 's1-p1']);
    expect((await order([T1, 's1-p1', 's2'])).status).toBe(204);
    expect(await marked()).toEqual([T1, 's1-p1', 's2']);
    expect((await order(['s1-p1', 'khong-co', T1, 's2'])).status).toBe(204);
    expect(await marked()).toEqual(['s1-p1', T1, 's2']);
    await put('s1');
    expect(await marked()).toEqual(['s1-p1', T1, 's2', 's1']);
    expect((await order(['A_B'])).status).toBe(400);
    expect((await order([T1, T1])).status).toBe(400);
  });

  it('migration 0016 gộp dòng và cắt mô tả cũ còn 256 ký tự', async () => {
    const script = readFileSync(new URL('../migrations/0016_today_order_description.sql', import.meta.url), 'utf8');
    const [update] = script.split('--> statement-breakpoint').filter((part) => part.includes('UPDATE "items"'));
    await sql`alter table items drop constraint items_description_check`;
    try {
      await sql`update items set description = ${` dòng một \n\n  dòng hai ${'x'.repeat(300)}`} where id = 's1'`;
      await sql.unsafe(update);
      const [{ description }] = await sql`select description from items where id = 's1'`;
      expect(description).toBe(`dòng một dòng hai ${'x'.repeat(238)}`);
      expect(description).toHaveLength(256);
    } finally {
      await sql`update items set description = ''`;
      await sql`alter table items add constraint items_description_check check (char_length(description) <= 256)`;
    }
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
