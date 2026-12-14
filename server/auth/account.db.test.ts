/** CAPTCHA, thu hồi phiên và tự đổi mật khẩu, trên database thật. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { createDb, type Connection } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { TEST_ORIGIN, TEST_USER } from '../test/session';
import { newCaptcha, storeCaptcha, useCaptcha } from './captcha';
import { createUser, resetPassword } from './users';

const url = requireTestDatabaseUrl(process.env);
const first = createDb(url);
const second = createDb(url);
const { db, sql } = first;
const IP = '192.0.2.1';
const appOf = (connection: Connection, ip = IP) =>
  createApp({ target: 'local', withDb: (run) => run(connection.db), origin: TEST_ORIGIN, clientIp: () => ip });
const app = appOf(first);
const WRONG = 'mat-khau-sai-hoan-toan';
const NEXT = 'mat-khau-moi-2';

const BAD = 'Sai username hoặc password, hãy thử lại.';
const INACTIVE = 'User cần active trước khi sử dụng, thông báo admin để thực hiện.';
const BAD_CAPTCHA = 'Mã xác nhận không đúng, hãy thử lại.';

const clean = () => sql`truncate auth_app.users, auth_app.sessions, auth_app.login_attempts, auth_app.captchas cascade`;

beforeAll(() => runMigrations(db));
beforeEach(async () => {
  await clean();
  await createUser(db, TEST_USER.username, TEST_USER.password);
});
afterAll(async () => {
  await clean();
  await first.close();
  await second.close();
});

type Failure = { error?: string; code?: string; captcha?: { id: string; image: string }; reason?: string };

const post = (path: string, body: unknown, cookie = '', target = app) =>
  target.request(path, {
    method: 'POST',
    headers: { origin: TEST_ORIGIN, 'content-type': 'application/json', cookie },
    body: JSON.stringify(body),
  });
const login = (password = TEST_USER.password, extra = {}, username = TEST_USER.username, target = app) =>
  post('/api/auth/login', { username, password, ...extra }, '', target);
const solved = async () => ({ captchaId: await storeCaptcha(db, IP, 'ACDEF'), captcha: 'ACDEF' });
const bodyOf = async (response: Response) => (await response.json()) as Failure;
const cookieOf = (response: Response) => response.headers.get('set-cookie')!.split(';')[0];
const get = (path: string, cookie = '') => app.request(path, { headers: { cookie } });
const count = async (table: 'captchas' | 'login_attempts') =>
  (await sql`select count(*)::int as n from ${sql(`auth_app.${table}`)}`)[0].n as number;

describe('captcha', () => {
  it('lưu bản băm; đúng mã không phân biệt hoa thường; dùng một lần', async () => {
    const id = await storeCaptcha(db, IP, 'ACDEF');
    const [row] = await sql`select answer_hash, expires_at - created_at = interval '5 minutes' as five from auth_app.captchas`;
    expect(row.answer_hash).not.toContain('ACDEF');
    expect(row.five).toBe(true);
    expect(await useCaptcha(db, id, ' acdef ')).toBe(true);
    expect(await useCaptcha(db, id, 'ACDEF')).toBe(false);
  });

  it('trả lời sai cũng làm mã hết dùng được', async () => {
    const id = await storeCaptcha(db, IP, 'ACDEF');
    expect(await useCaptcha(db, id, 'XXXXX')).toBe(false);
    expect(await useCaptcha(db, id, 'ACDEF')).toBe(false);
  });

  it('hết hạn thì không nhận', async () => {
    const id = await storeCaptcha(db, IP, 'ACDEF');
    await sql`update auth_app.captchas set expires_at = now() - interval '1 second'`;
    expect(await useCaptcha(db, id, 'ACDEF')).toBe(false);
  });

  it('gửi cùng một mã hai lần một lúc chỉ một lần được nhận', async () => {
    const id = await storeCaptcha(db, IP, 'ACDEF');
    const results = await Promise.all([useCaptcha(db, id, 'ACDEF'), useCaptcha(second.db, id, 'ACDEF')]);
    expect(results.sort()).toEqual([false, true]);
  });

  it('mỗi IP giữ tối đa 20 mã còn hạn', { timeout: 20000 }, async () => {
    for (let n = 0; n < 22; n++) await storeCaptcha(db, IP, 'ACDEF');
    await storeCaptcha(db, '192.0.2.9', 'ACDEF');
    expect(await count('captchas')).toBe(21);
  });

  it('mỗi IP lấy tối đa 10 mã mới trong một phút; IP khác không bị ảnh hưởng', async () => {
    for (let n = 0; n < 10; n++) expect(await newCaptcha(db, IP)).not.toBeNull();
    expect(await newCaptcha(db, IP)).toBeNull();
    expect(await newCaptcha(db, '192.0.2.9')).not.toBeNull();
    await sql`update auth_app.captchas set created_at = now() - interval '2 minutes'`;
    expect(await newCaptcha(db, IP)).not.toBeNull();
  });

  it('GET /api/auth/captcha quá giới hạn thì trả 429', async () => {
    for (let n = 0; n < 10; n++) await newCaptcha(db, IP);
    const response = await get('/api/auth/captcha');
    expect(response.status).toBe(429);
    expect((await response.json()) as { error?: string }).toMatchObject({ error: expect.any(String) });
  });

  it('đăng nhập sai khi hết lượt lấy mã vẫn trả 401, chỉ không kèm mã mới', async () => {
    for (let n = 0; n < 10; n++) await newCaptcha(db, IP);
    const response = await login(WRONG);
    expect(response.status).toBe(401);
    const body = await bodyOf(response);
    expect(body).toMatchObject({ error: BAD, code: 'credentials' });
    expect(body.captcha).toBeUndefined();
  });

  it('GET /api/auth/captcha không cần đăng nhập, trả ảnh SVG', async () => {
    const response = await get('/api/auth/captcha');
    expect(response.status).toBe(200);
    const { captcha } = await bodyOf(response);
    expect(captcha!.image).toMatch(/^data:image\/svg\+xml;base64,/);
    expect(captcha!.id).toBeTruthy();
  });
});

describe('đăng nhập cần mã', () => {
  it('sai lần đầu thì trả kèm mã', async () => {
    const body = await bodyOf(await login(WRONG));
    expect(body).toMatchObject({ error: BAD, code: 'credentials' });
    expect(body.captcha!.image).toMatch(/^data:image/);
  });

  it('thiếu mã thì từ chối trước khi kiểm mật khẩu, không tính lần sai', async () => {
    await login(WRONG);
    const response = await login(TEST_USER.password);
    expect(response.status).toBe(401);
    expect(await bodyOf(response)).toMatchObject({ code: 'captcha-needed' });
    expect(await count('login_attempts')).toBe(1);
  });

  it('mã sai thì báo đúng câu và tính vào giới hạn', async () => {
    await login(WRONG);
    const { captchaId } = await solved();
    const response = await login(TEST_USER.password, { captchaId, captcha: 'XXXXX' });
    expect(await bodyOf(response)).toMatchObject({ error: BAD_CAPTCHA, code: 'captcha' });
    expect(await count('login_attempts')).toBe(2);
  });

  it('mã đúng và mật khẩu đúng thì vào, lần sau không cần mã', async () => {
    await login(WRONG);
    expect((await login(TEST_USER.password, await solved())).status).toBe(200);
    expect((await login()).status).toBe(200);
  });

  it('IP đã sai 3 lần thì username khác cũng cần mã', async () => {
    for (const name of ['mot-nguoi', 'hai-nguoi', 'ba-nguoi']) await login(WRONG, {}, name);
    expect(await bodyOf(await login())).toMatchObject({ code: 'captcha-needed' });
  });

  /** `n` lần sai vào cùng một username, mỗi lần từ một địa chỉ khác. */
  const failFromElsewhere = async (n: number, username = TEST_USER.username) => {
    for (let i = 0; i < n; i++) await login(WRONG, {}, username, appOf(first, `198.51.100.${i + 1}`));
  };
  const fresh = () => appOf(first, '203.0.113.9');

  it('username sai 5 lần từ nhiều địa chỉ thì địa chỉ mới cũng cần mã, không bị khóa', { timeout: 20000 }, async () => {
    await failFromElsewhere(5);
    const response = await login(TEST_USER.password, {}, TEST_USER.username, fresh());
    expect(await bodyOf(response)).toMatchObject({ code: 'captcha-needed' });
    expect((await login(TEST_USER.password, await solved(), TEST_USER.username, fresh())).status).toBe(200);
  });

  it('mới 4 lần từ nơi khác, hoặc 5 lần vào username khác, thì chưa cần mã', { timeout: 20000 }, async () => {
    await failFromElsewhere(4);
    await failFromElsewhere(5, 'nguoi-khac');
    expect((await login(TEST_USER.password, {}, TEST_USER.username, fresh())).status).toBe(200);
  });

  it('lần sai quá 15 phút không còn tính theo username', { timeout: 20000 }, async () => {
    await failFromElsewhere(5);
    await sql`update auth_app.login_attempts set attempted_at = now() - interval '16 minutes'`;
    expect((await login(TEST_USER.password, {}, TEST_USER.username, fresh())).status).toBe(200);
  });

  it('đoán song song không kèm mã: tối đa một mật khẩu được kiểm', { timeout: 20000 }, async () => {
    const apps = [app, appOf(second)];
    const responses = await Promise.all(
      Array.from({ length: 8 }, (_, n) => login(WRONG, {}, TEST_USER.username, apps[n % 2])),
    );
    const codes = await Promise.all(responses.map(async (r) => (await bodyOf(r)).code));
    expect(codes.filter((code) => code === 'credentials').length).toBeLessThanOrEqual(1);
  });

  it('tài khoản bị khóa: chỉ báo khi mật khẩu đúng', async () => {
    await sql`update auth_app.users set is_active = false`;
    expect(await bodyOf(await login(WRONG))).toMatchObject({ error: BAD });
    const response = await login(TEST_USER.password, await solved());
    expect(response.status).toBe(401);
    expect(await bodyOf(response)).toMatchObject({ error: INACTIVE, code: 'inactive' });
    expect(response.headers.get('set-cookie')).toBeNull();
  });
});

describe('phiên bị thu hồi', () => {
  it('cấp lại mật khẩu: 401 kèm lý do; người lạ vẫn nhận 401 rỗng', async () => {
    const cookie = cookieOf(await login());
    await resetPassword(db, TEST_USER.username, NEXT);
    const response = await get('/api/auth/me', cookie);
    expect(response.status).toBe(401);
    expect(await bodyOf(response)).toEqual({ reason: 'relogin' });
    expect(await (await get('/api/auth/me')).text()).toBe('');
    expect(await (await get('/api/auth/me', `__Host-mypm_session=${'a'.repeat(43)}`)).text()).toBe('');
  });

  it('phiên đã thu hồi nhưng quá hạn thì như hết phiên', async () => {
    const cookie = cookieOf(await login());
    await resetPassword(db, TEST_USER.username, NEXT);
    await sql`update auth_app.sessions set expires_at = now() - interval '1 second'`;
    expect(await (await get('/api/auth/me', cookie)).text()).toBe('');
  });

  it('vẫn đăng xuất được và đăng nhập lại được khi còn giữ cookie cũ', async () => {
    const cookie = cookieOf(await login());
    await resetPassword(db, TEST_USER.username, NEXT);
    expect((await post('/api/auth/login', { username: TEST_USER.username, password: NEXT }, cookie)).status).toBe(200);
    expect((await post('/api/auth/logout', {}, cookie)).status).toBe(204);
    expect(await (await get('/api/auth/me', cookie)).text()).toBe('');
  });

  it('khóa rồi mở lại: phiên cũ không sống lại nếu đã đánh dấu thu hồi', async () => {
    const cookie = cookieOf(await login());
    await sql`update auth_app.sessions set revoked_reason = 'disabled'`;
    expect((await get('/api/auth/me', cookie)).status).toBe(401);
  });
});

describe('tự đổi mật khẩu', () => {
  const check = (cookie: string, password: string) => post('/api/auth/password/check', { password }, cookie);
  const change = (cookie: string, current: string, password: string) =>
    post('/api/auth/password', { current, password }, cookie);

  it('chưa đăng nhập thì không dùng được', async () => {
    expect((await check('', TEST_USER.password)).status).toBe(401);
    expect((await change('', TEST_USER.password, NEXT)).status).toBe(401);
  });

  it('kiểm mật khẩu hiện tại', async () => {
    const cookie = cookieOf(await login());
    expect((await check(cookie, TEST_USER.password)).status).toBe(204);
    const response = await check(cookie, WRONG);
    expect(response.status).toBe(400);
    expect(await bodyOf(response)).toEqual({ error: 'Mật khẩu hiện tại không đúng.' });
  });

  it('dò mật khẩu hiện tại bị chặn sau 5 lần', { timeout: 20000 }, async () => {
    const cookie = cookieOf(await login());
    for (let n = 0; n < 5; n++) expect((await check(cookie, WRONG)).status).toBe(400);
    expect((await check(cookie, TEST_USER.password)).status).toBe(429);
    expect((await change(cookie, TEST_USER.password, NEXT)).status).toBe(429);
  });

  it.each([
    ['sai mật khẩu hiện tại', WRONG, NEXT, 'Mật khẩu hiện tại không đúng.'],
    ['mật khẩu mới ngắn', TEST_USER.password, '1234567', 'Mật khẩu cần ít nhất 8 ký tự.'],
    ['mật khẩu mới trùng cũ', TEST_USER.password, TEST_USER.password, 'Mật khẩu mới phải khác mật khẩu hiện tại.'],
  ])('từ chối khi %s', async (_, current, password, message) => {
    const cookie = cookieOf(await login());
    const response = await change(cookie, current, password);
    expect(response.status).toBe(400);
    expect(await bodyOf(response)).toEqual({ error: message });
    expect((await get('/api/auth/me', cookie)).status).toBe(200);
  });

  it('thành công thì mọi phiên bị thu hồi và mật khẩu mới dùng được', async () => {
    const mine = cookieOf(await login());
    const other = cookieOf(await login());
    expect((await change(mine, TEST_USER.password, NEXT)).status).toBe(204);
    for (const cookie of [mine, other]) {
      expect(await bodyOf(await get('/api/auth/me', cookie))).toEqual({ reason: 'relogin' });
    }
    expect((await login()).status).toBe(401);
    expect((await login(NEXT, await solved())).status).toBe(200);
  });

  it('trang khác gọi sang thì 403', async () => {
    const cookie = cookieOf(await login());
    const response = await app.request('/api/auth/password', {
      method: 'POST',
      headers: { origin: TEST_ORIGIN, 'content-type': 'application/json', 'sec-fetch-site': 'cross-site', cookie },
      body: JSON.stringify({ current: TEST_USER.password, password: NEXT }),
    });
    expect(response.status).toBe(403);
  });
});
