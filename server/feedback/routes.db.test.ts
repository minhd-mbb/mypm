import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { createSession } from '../auth/sessions';
import { SESSION_COOKIE } from '../auth/routes';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { signedIn, TEST_ORIGIN } from '../test/session';
import { MAX_FEEDBACK_CHARS } from './store';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => '192.0.2.1' });
let headers: Awaited<ReturnType<typeof signedIn>>;

beforeAll(() => runMigrations(db));
beforeEach(async () => {
  await sql`truncate auth_app.users cascade`;
  headers = await signedIn(db);
});
afterAll(async () => {
  await sql`truncate auth_app.users cascade`;
  await connection.close();
});

const read = (cookie = headers.cookie) => app.request('/api/feedback', { headers: { cookie } });
const save = (body: unknown, extra: Record<string, string> = {}) =>
  app.request('/api/feedback', {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json', ...extra },
    body: JSON.stringify(body),
  });
const rows = async () => (await sql`select count(*)::int as n from auth_app.feedback`)[0].n as number;
/** Người dùng thứ hai (ứng dụng hiện chỉ cho tạo một tài khoản nên thêm thẳng vào bảng). */
const otherCookie = async () => {
  const [user] = await sql`
    insert into auth_app.users (username, password_hash) values ('nguoi-khac', 'x') returning id`;
  return `${SESSION_COOKIE}=${await createSession(db, user.id as string)}`;
};

describe('feedback', () => {
  it('chưa đăng nhập thì 401 rỗng', async () => {
    const response = await app.request('/api/feedback');
    expect(response.status).toBe(401);
    expect(await response.text()).toBe('');
  });

  it('chưa lưu lần nào thì rỗng', async () => {
    const response = await read();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ content: '', updatedAt: null });
  });

  it('lưu rồi đọc lại đúng nội dung và giờ lưu', async () => {
    const content = 'Dòng một\nDòng hai: chữ có dấu';
    const response = await save({ content });
    expect(response.status).toBe(200);
    const { updatedAt } = (await response.json()) as { updatedAt: string };
    expect(Number.isNaN(Date.parse(updatedAt))).toBe(false);
    expect(await (await read()).json()).toEqual({ content, updatedAt });
  });

  it('lưu lần hai ghi đè, vẫn một dòng', async () => {
    await save({ content: 'cũ' });
    await save({ content: 'mới' });
    expect(await (await read()).json()).toMatchObject({ content: 'mới' });
    expect(await rows()).toBe(1);
  });

  it.each(['', '  \n '])('nội dung trắng %j thì xóa bản đã lưu', async (content) => {
    await save({ content: 'cũ' });
    expect(await (await save({ content })).json()).toEqual({ updatedAt: null });
    expect(await rows()).toBe(0);
  });

  it('mỗi người chỉ thấy và ghi bản của mình', async () => {
    await save({ content: 'của tôi' });
    const cookie = await otherCookie();
    expect(await (await read(cookie)).json()).toEqual({ content: '', updatedAt: null });
    await save({ content: 'của người khác' }, { cookie });
    expect(await (await read()).json()).toMatchObject({ content: 'của tôi' });
    expect(await rows()).toBe(2);
  });

  it('nhận đúng giới hạn, kể cả khi mọi ký tự đều phải escape', async () => {
    expect((await save({ content: 'ữ'.repeat(MAX_FEEDBACK_CHARS) })).status).toBe(200);
    expect((await save({ content: `a${'\u0001'.repeat(MAX_FEEDBACK_CHARS - 1)}` })).status).toBe(200);
  });

  it.each([
    ['quá dài', { content: 'a'.repeat(MAX_FEEDBACK_CHARS + 1) }],
    ['có ký tự NUL', { content: 'a\u0000b' }],
    ['không phải chữ', { content: 1 }],
    ['có trường lạ', { content: 'a', userId: 'ai-do' }],
    ['thiếu nội dung', {}],
  ])('từ chối nội dung %s', async (_, body) => {
    expect((await save(body)).status).toBe(400);
    expect(await rows()).toBe(0);
  });

  it('từ chối gói quá lớn', async () => {
    expect((await save({ content: 'a'.repeat(200_000) })).status).toBe(413);
  });

  it('từ chối request từ địa chỉ khác', async () => {
    expect((await save({ content: 'a' }, { origin: 'http://khac.test' })).status).toBe(403);
    expect(await rows()).toBe(0);
  });

  it('xóa tài khoản thì feedback đi theo', async () => {
    await save({ content: 'a' });
    await sql`delete from auth_app.users`;
    expect(await rows()).toBe(0);
  });
});
