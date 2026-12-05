import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { createApp } from '../app';
import { SESSION_COOKIE } from '../auth/routes';
import { createSession } from '../auth/sessions';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { signedIn, TEST_ORIGIN } from '../test/session';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => 'local' });
const seed = createSeed();
const LEAF = 's1-p1-e1-t1-u1';
const OTHER_ITEM = 's1-p1-e1-t1-u2';
let me: Awaited<ReturnType<typeof signedIn>>;

beforeAll(() => runMigrations(db));
beforeEach(async () => {
  await sql`truncate auth_app.users cascade`;
  await seedDatabase(db, seed, { reset: true });
  me = await signedIn(db);
});
afterAll(async () => {
  await sql`truncate auth_app.users cascade`;
  await connection.close();
});

const headers = (extra: Record<string, string> = {}) => ({ ...me, ...extra });
const get = (path: string, who = me) => app.request(path, { headers: who });
const post = (body: unknown) =>
  app.request('/api/checkins', { method: 'POST', headers: headers({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
const del = (id: number | string, who = me) => app.request(`/api/checkins/${id}`, { method: 'DELETE', headers: who });
const count = async () => (await sql`select count(*)::int as n from checkins`)[0].n as number;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
/** Người dùng thứ hai (ứng dụng hiện chỉ cho tạo một tài khoản nên thêm thẳng vào bảng). */
const other = async () => {
  const [user] = await sql`insert into auth_app.users (username, password_hash, role) values ('nguoi-khac', 'x', 'superadmin') returning id`;
  const cookie = `${SESSION_COOKIE}=${await createSession(db, user.id as string)}`;
  return { who: { cookie, origin: TEST_ORIGIN }, id: user.id as string };
};
/** Thêm thẳng một dòng với giờ chỉ định (API không nhận giờ từ người dùng). */
const insertAt = async (userId: string, item: string, at: string, note = '') =>
  Number((await sql`insert into checkins (item_id, user_id, checked_at, note) values (${item}, ${userId}, ${at}, ${note}) returning id`)[0].id);
const myId = async () => (await sql`select id from auth_app.users where username = 'thu-nghiem'`)[0].id as string;

describe('POST /api/checkins', () => {
  it('thêm được, trả dòng vừa tạo; giờ do server đặt, ghi chú bị cắt khoảng trắng', async () => {
    const response = await post({ itemId: LEAF, note: '  Xong phần A  ' });
    expect(response.status).toBe(201);
    const { checkin } = (await response.json()) as { checkin: { id: number; at: string; note: string } };
    expect(checkin.note).toBe('Xong phần A');
    expect(Math.abs(Date.now() - Date.parse(checkin.at))).toBeLessThan(60_000);
    const [row] = await sql`select item_id, user_id, note from checkins where id = ${checkin.id}`;
    expect(row).toEqual({ item_id: LEAF, user_id: await myId(), note: 'Xong phần A' });
  });

  it('không ghi chú vẫn được; ghi chú chữ có dấu và ký tự đặc biệt lưu nguyên', async () => {
    expect((await post({ itemId: LEAF, note: '' })).status).toBe(201);
    const note = `Triển khai “đặc biệt” — nháy ' và " cùng \\ ; '); drop table items; --`;
    expect((await post({ itemId: LEAF, note })).status).toBe(201);
    expect((await sql`select note from checkins order by id desc limit 1`)[0].note).toBe(note);
  });

  it('một mục check-in được nhiều lần', async () => {
    await post({ itemId: LEAF, note: 'một' });
    await post({ itemId: LEAF, note: 'hai' });
    expect(await count()).toBe(2);
  });

  it('mục không tồn tại thì 409 kèm lý do, không ghi gì', async () => {
    const response = await post({ itemId: 'khong-co', note: '' });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'Mục không còn tồn tại.' });
    expect(await count()).toBe(0);
  });
});

describe('GET /api/checkins/today', () => {
  it('đếm theo mục từ giờ đã nêu, chỉ của mình', async () => {
    const mine = await myId();
    const { id: theirs } = await other();
    await insertAt(mine, LEAF, hoursAgo(1));
    await insertAt(mine, LEAF, hoursAgo(2));
    await insertAt(mine, OTHER_ITEM, hoursAgo(3));
    await insertAt(mine, LEAF, hoursAgo(30));
    await insertAt(theirs, LEAF, hoursAgo(1));
    const response = await get(`/api/checkins/today?since=${encodeURIComponent(hoursAgo(5))}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ counts: { [LEAF]: 2, [OTHER_ITEM]: 1 } });
  });

  it('chưa có gì thì rỗng', async () => {
    const response = await get(`/api/checkins/today?since=${encodeURIComponent(hoursAgo(1))}`);
    expect(await response.json()).toEqual({ counts: {} });
  });
});

describe('GET /api/checkins?item=', () => {
  it('mới trước, chỉ của mình và của mục đó', async () => {
    const mine = await myId();
    const { id: theirs } = await other();
    const old = await insertAt(mine, LEAF, hoursAgo(10), 'cũ');
    const recent = await insertAt(mine, LEAF, hoursAgo(1), 'mới');
    await insertAt(mine, OTHER_ITEM, hoursAgo(1), 'mục khác');
    await insertAt(theirs, LEAF, hoursAgo(1), 'của người khác');
    const body = (await (await get(`/api/checkins?item=${LEAF}`)).json()) as { rows: { id: number; note: string }[]; total: number };
    expect(body.rows.map((r) => [r.id, r.note])).toEqual([[recent, 'mới'], [old, 'cũ']]);
    expect(body.total).toBe(2);
  });

  it('tối đa 200 dòng mới nhất, total là tổng thật', async () => {
    const mine = await myId();
    await sql`
      insert into checkins (item_id, user_id, checked_at, note)
      select ${LEAF}, ${mine}, now() - make_interval(mins => g), 'dòng ' || g from generate_series(1, 230) g`;
    const body = (await (await get(`/api/checkins?item=${LEAF}`)).json()) as { rows: { note: string }[]; total: number };
    expect(body.rows).toHaveLength(200);
    expect(body.rows[0].note).toBe('dòng 1');
    expect(body.rows[199].note).toBe('dòng 200');
    expect(body.total).toBe(230);
  });

  it('mục chưa có check-in thì rỗng', async () => {
    expect(await (await get(`/api/checkins?item=${LEAF}`)).json()).toEqual({ rows: [], total: 0 });
  });
});

describe('GET /api/checkins/range', () => {
  const FROM = '2026-11-01T00:00:00.000Z';
  const TO = '2026-12-01T00:00:00.000Z';
  const read = async (who = me) => {
    const response = await get(`/api/checkins/range?from=${FROM}&to=${TO}`, who);
    expect(response.status).toBe(200);
    return (await response.json()) as { rows: { id: number; itemId: string; at: string; note: string }[]; truncated: boolean };
  };

  it('mọi mục của mình trong khoảng, mới trước; tính from, không tính to', async () => {
    const mine = await myId();
    const { id: theirs } = await other();
    const first = await insertAt(mine, LEAF, FROM, 'đầu kỳ');
    const second = await insertAt(mine, OTHER_ITEM, '2026-11-15T08:00:00.000Z', 'giữa kỳ');
    await insertAt(mine, LEAF, '2026-10-31T23:59:59.000Z', 'trước kỳ');
    await insertAt(mine, LEAF, TO, 'đầu kỳ sau');
    await insertAt(theirs, LEAF, '2026-11-10T00:00:00.000Z', 'của người khác');
    expect(await read()).toEqual({
      rows: [
        { id: second, itemId: OTHER_ITEM, at: '2026-11-15T08:00:00.000Z', note: 'giữa kỳ' },
        { id: first, itemId: LEAF, at: FROM, note: 'đầu kỳ' },
      ],
      truncated: false,
    });
  });

  it('tối đa 1000 dòng mới nhất và báo đã cắt', async () => {
    await sql`
      insert into checkins (item_id, user_id, checked_at, note)
      select ${LEAF}, ${await myId()}, ${FROM}::timestamptz + make_interval(mins => g), 'dòng ' || g from generate_series(1, 1001) g`;
    const body = await read();
    expect(body.rows).toHaveLength(1000);
    expect(body.rows[0].note).toBe('dòng 1001');
    expect(body.truncated).toBe(true);
  });

  it('người không phải Superadmin: mục ngoài phạm vi được gán không trả về', async () => {
    const { who, id } = await other();
    await sql`update auth_app.users set role = 'user' where id = ${id}`;
    await insertAt(id, LEAF, '2026-11-10T00:00:00.000Z', 'trong');
    await insertAt(id, 's2', '2026-11-11T00:00:00.000Z', 'ngoài');
    expect((await read(who)).rows).toEqual([]);
    await sql`insert into auth_app.grants (user_id, item_id) values (${id}, 's1')`;
    expect((await read(who)).rows.map((row) => row.note)).toEqual(['trong']);
  });
});

describe('DELETE /api/checkins/:id', () => {
  it('xóa dòng của mình: 204 và mất', async () => {
    const id = await insertAt(await myId(), LEAF, hoursAgo(1));
    expect((await del(id)).status).toBe(204);
    expect(await count()).toBe(0);
  });

  it('dòng của người khác: 204 nhưng dòng còn nguyên', async () => {
    const { id: theirs } = await other();
    const id = await insertAt(theirs, LEAF, hoursAgo(1));
    expect((await del(id)).status).toBe(204);
    expect(await count()).toBe(1);
  });

  it('người khác không xóa được dòng của mình', async () => {
    const id = await insertAt(await myId(), LEAF, hoursAgo(1));
    const { who } = await other();
    expect((await del(id, who)).status).toBe(204);
    expect(await count()).toBe(1);
  });

  it('dòng không còn thì 204', async () => {
    expect((await del(999999)).status).toBe(204);
  });
});

describe('xóa mục kéo theo check-in', () => {
  it('xóa mục qua API thay đổi thì check-in của nó cũng mất', async () => {
    await post({ itemId: LEAF, note: '' });
    const response = await app.request('/api/changes', {
      method: 'POST',
      headers: headers({ 'content-type': 'application/json' }),
      body: JSON.stringify({ changes: [{ op: 'delete', id: LEAF }] }),
    });
    expect(response.status).toBe(200);
    expect(await count()).toBe(0);
  });
});
