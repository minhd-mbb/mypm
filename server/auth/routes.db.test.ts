import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { createDb, type Connection } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { TEST_ORIGIN, TEST_USER } from '../test/session';
import { storeCaptcha } from './captcha';
import { createUser } from './users';

const url = requireTestDatabaseUrl(process.env);
// Hai kết nối để thử request chạy cùng lúc.
const first = createDb(url);
const second = createDb(url);
const { db, sql } = first;
const appOf = (connection: Connection) =>
  createApp({ target: 'local', withDb: (run) => run(connection.db), origin: TEST_ORIGIN, clientIp: () => '192.0.2.1' });
const app = appOf(first);
const WRONG = 'mat-khau-sai-hoan-toan';

beforeAll(() => runMigrations(db));
beforeEach(async () => {
  await sql`truncate auth_app.users, auth_app.sessions, auth_app.login_attempts, auth_app.captchas, auth_app.feedback cascade`;
  await createUser(db, TEST_USER.username, TEST_USER.password);
});
afterAll(async () => {
  await sql`truncate auth_app.users, auth_app.sessions, auth_app.login_attempts, auth_app.feedback cascade`;
  await first.close();
  await second.close();
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}, target = app) =>
  target.request(path, {
    method: 'POST',
    headers: { origin: TEST_ORIGIN, 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
const login = (password = TEST_USER.password, username = TEST_USER.username, target = app, extra = {}) =>
  post('/api/auth/login', { username, password, ...extra }, {}, target);
/** Đăng nhập kèm một mã xác nhận đúng. */
const solvedLogin = async (password = TEST_USER.password, username = TEST_USER.username, target = app) => {
  const captchaId = await storeCaptcha(db, '192.0.2.1', 'ACDEF');
  return login(password, username, target, { captchaId, captcha: 'acdef' });
};
const cookieOf = (response: Response) => response.headers.get('set-cookie')!.split(';')[0];
const me = (cookie: string) => app.request('/api/auth/me', { headers: { cookie } });
const count = async (table: 'sessions' | 'login_attempts') =>
  (await sql`select count(*)::int as n from ${sql(`auth_app.${table}`)}`)[0].n as number;

describe('đăng nhập', () => {
  it('đúng thì đặt cookie an toàn và trả người dùng', async () => {
    const response = await login();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ user: { username: TEST_USER.username, role: 'superadmin' } });
    const [pair, ...attributes] = response.headers.get('set-cookie')!.split('; ');
    expect(pair).toMatch(/^__Host-mypm_session=[A-Za-z0-9_-]{43}$/);
    expect(attributes.sort()).toEqual(['HttpOnly', 'Max-Age=604800', 'Path=/', 'SameSite=Lax', 'Secure']);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('sai mật khẩu và sai username trả lời giống nhau', async () => {
    const wrongPassword = await login(WRONG);
    const wrongName = await login(TEST_USER.password, 'khong-co');
    expect([wrongPassword.status, wrongName.status]).toEqual([401, 401]);
    for (const response of [wrongPassword, wrongName]) {
      expect(await response.json()).toMatchObject({ error: 'Sai username hoặc password, hãy thử lại.', code: 'credentials' });
    }
    expect(wrongPassword.headers.get('set-cookie')).toBeNull();
    expect(await count('sessions')).toBe(0);
  });

  it.each(['ab', 'x'.repeat(200), 'a\u0000b'])('username lạ %j chỉ trả 401', async (username) => {
    expect((await login(WRONG, username)).status).toBe(401);
  });

  it('mỗi lần đăng nhập cấp phiên mới', async () => {
    expect(cookieOf(await login())).not.toBe(cookieOf(await login()));
    expect(await count('sessions')).toBe(2);
  });

  it('me chỉ trả id, username, role, modules', async () => {
    const response = await me(cookieOf(await login()));
    expect(response.status).toBe(200);
    const { user } = (await response.json()) as { user: Record<string, unknown> };
    expect(Object.keys(user).sort()).toEqual(['id', 'modules', 'role', 'username']);
  });

  it('đăng nhập rồi đọc được dữ liệu và health', async () => {
    const cookie = cookieOf(await login());
    expect((await app.request('/api/items', { headers: { cookie } })).status).toBe(200);
    const health = await app.request('/api/health', { headers: { cookie } });
    expect(await health.json()).toEqual({ ok: true, target: 'local' });
  });

  it('đăng xuất thu hồi phiên và xóa cookie', async () => {
    const cookie = cookieOf(await login());
    const response = await post('/api/auth/logout', {}, { cookie });
    expect(response.status).toBe(204);
    expect(response.headers.get('set-cookie')).toMatch(/^__Host-mypm_session=;.*Max-Age=0/);
    expect((await me(cookie)).status).toBe(401);
  });

  it('tài khoản bị khóa thì phiên đang có mất quyền', async () => {
    const cookie = cookieOf(await login());
    await sql`update auth_app.users set is_active = false`;
    const response = await app.request('/api/items', { headers: { cookie } });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ reason: 'relogin' });
  });

  it('trang khác gọi sang thì 403', async () => {
    const response = await post(
      '/api/auth/login',
      { username: TEST_USER.username, password: TEST_USER.password },
      { 'sec-fetch-site': 'cross-site' },
    );
    expect(response.status).toBe(403);
  });
});

describe('database lỗi giữa lúc đăng nhập', () => {
  it('trả 500 chung chung; log không có mật khẩu hay câu lệnh', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    // Đổi tên bảng để chính câu lệnh kiểm mật khẩu (có mật khẩu trong tham số) bị lỗi thật.
    await sql`alter table auth_app.users rename to users_tam`;
    try {
      const response = await login();
      expect(response.status).toBe(500);
      expect(await response.text()).toBe('{"error":"Lỗi máy chủ."}');
      const written = JSON.stringify(log.mock.calls);
      // 42P01: bảng không tồn tại.
      expect(written).toContain('42P01');
      expect(written).not.toContain(TEST_USER.password);
      expect(written).not.toContain('crypt');
    } finally {
      await sql`alter table auth_app.users_tam rename to users`;
    }
  });
});

describe('chống dò', () => {
  it('sau 5 lần sai, lần thứ 6 bị chặn dù đúng mật khẩu', { timeout: 20000 }, async () => {
    for (let n = 0; n < 5; n++) expect((await solvedLogin(WRONG)).status).toBe(401);
    const response = await solvedLogin();
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: 'Thử quá nhiều lần. Đợi 15 phút rồi thử lại.' });
    expect(await count('sessions')).toBe(0);
    expect(await count('login_attempts')).toBe(5);
  });

  it('gửi song song không vượt được ngưỡng', { timeout: 20000 }, async () => {
    const apps = [app, appOf(second)];
    const responses = await Promise.all(
      Array.from({ length: 10 }, (_, n) => solvedLogin(WRONG, TEST_USER.username, apps[n % 2])),
    );
    const statuses = responses.map((response) => response.status);
    expect(statuses.filter((status) => status === 401).length).toBeLessThanOrEqual(5);
    expect(statuses.every((status) => status === 401 || status === 429)).toBe(true);
  });
});
