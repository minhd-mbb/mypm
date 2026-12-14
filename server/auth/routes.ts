/** Đăng nhập, đăng xuất, đổi mật khẩu và chốt kiểm phiên của mọi route. */
import { Hono, type MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import type { Database } from '../db/client';
import { limitBody, notCrossSite, sameOriginJson } from '../http';
import { logEvent } from '../log';
import { captchaRequired, discardAttempt, isBlocked, markSuccess, purgeOldAttempts, recordAttempt } from './attempts';
import { newCaptcha, useCaptcha } from './captcha';
import { MAX_USERNAME_CHARS, normalizeUsername, passwordProblem } from './credentials';
import { ipKey } from './ip';
import { createSession, deleteSession, findSession, purgeExpiredSessions, SESSION_MAX_SECONDS } from './sessions';
import { isToken } from './token';
import { changePassword, verifyCredentials, type User } from './users';

export const SESSION_COOKIE = '__Host-mypm_session';
const LOGIN_PATH = '/api/auth/login';
const CAPTCHA_PATH = '/api/auth/captcha';
const LOGOUT_PATH = '/api/auth/logout';
const MAX_LOGIN_BYTES = 4096;
const FAILED = {
  credentials: 'Sai username hoặc password, hãy thử lại.',
  inactive: 'User cần active trước khi sử dụng, thông báo admin để thực hiện.',
  captcha: 'Mã xác nhận không đúng, hãy thử lại.',
  'captcha-needed': 'Nhập mã xác nhận để tiếp tục.',
} as const;
const WRONG_CURRENT = 'Mật khẩu hiện tại không đúng.';
const SAME_PASSWORD = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
const INVALID = 'Dữ liệu gửi lên không hợp lệ.';
const TOO_MANY = 'Thử quá nhiều lần. Đợi 15 phút rồi thử lại.';
const TOO_MANY_CAPTCHAS = 'Lấy mã quá nhiều lần. Đợi một phút rồi thử lại.';

export type AuthEnv = { Variables: { user: User; token: string } };

export interface AuthDeps {
  withDb: <T>(run: (db: Database) => Promise<T>) => Promise<T>;
  /** Địa chỉ của máy gọi, theo cách nơi chạy biết được (Workers: header `CF-Connecting-IP`). */
  clientIp: (request: Request) => string;
}

/**
 * Mặc định chặn: mọi route cần phiên còn hiệu lực, trừ đăng nhập và lấy mã xác nhận. Chưa đăng nhập thì trả 401
 * rỗng, không cho biết route có tồn tại hay không. Phiên bị thu hồi thì nói rõ lý do cho đúng người giữ token,
 * và chỉ còn dùng được để đăng xuất.
 */
export const requireUser =
  ({ withDb }: AuthDeps): MiddlewareHandler<AuthEnv> =>
  async (c, next) => {
    const { method, path } = c.req;
    if ((method === 'POST' && path === LOGIN_PATH) || (method === 'GET' && path === CAPTCHA_PATH)) return next();
    const token = getCookie(c, SESSION_COOKIE);
    if (!isToken(token)) return c.body(null, 401);
    const user = await withDb((db) => findSession(db, token));
    if (!user) return c.body(null, 401);
    if (user === 'revoked') {
      if (method !== 'POST' || path !== LOGOUT_PATH) return c.json({ reason: 'relogin' }, 401);
    } else {
      c.set('user', user);
    }
    c.set('token', token);
    await next();
  };

const secret = z.string().min(1).max(200);
const credentials = z.strictObject({
  username: secret,
  password: secret,
  captchaId: z.string().max(100).optional(),
  captcha: z.string().max(20).optional(),
});
const currentOnly = z.strictObject({ password: secret });
const passwordChange = z.strictObject({ current: secret, password: secret });

/** Tên được ghi vào bảng lần thử: chữ thường, cắt ngắn, bỏ ký tự database không nhận. */
const attemptName = (raw: string) =>
  [...raw.trim().toLowerCase().replaceAll('\u0000', '')].slice(0, MAX_USERNAME_CHARS).join('');

/** Mật khẩu hiện tại của người đang đăng nhập; tính vào cùng giới hạn chống dò với đăng nhập. */
async function checkCurrent(db: Database, user: User, ip: string, password: string): Promise<'ok' | 'wrong' | 'blocked'> {
  const name = attemptName(user.username);
  const attempt = await recordAttempt(db, name, ip);
  if (await isBlocked(db, attempt, name, ip)) {
    await discardAttempt(db, attempt);
    return 'blocked';
  }
  const verified = await verifyCredentials(db, user.username, password);
  if (!verified || verified === 'inactive') return 'wrong';
  await markSuccess(db, attempt, name, ip);
  return 'ok';
}

export function authRoutes({ withDb, clientIp }: AuthDeps) {
  const routes = new Hono<AuthEnv>();
  const ipOf = (request: Request) => ipKey(clientIp(request));

  routes.get('/captcha', notCrossSite, async (c) => {
    const captcha = await withDb((db) => newCaptcha(db, ipOf(c.req.raw)));
    return captcha ? c.json({ captcha }) : c.json({ error: TOO_MANY_CAPTCHAS }, 429);
  });

  routes.post('/login', sameOriginJson, limitBody(MAX_LOGIN_BYTES), async (c) => {
    const input = credentials.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: INVALID }, 400);
    const { username, password, captchaId, captcha } = input.data;
    const name = attemptName(username);
    const ip = ipOf(c.req.raw);

    return withDb(async (db) => {
      /** Mọi lần đăng nhập không thành đều kèm một mã mới cho lần sau (trừ khi IP đã lấy quá nhiều mã). */
      const refuse = async (code: keyof typeof FAILED) => {
        const captcha = await newCaptcha(db, ip);
        return c.json({ error: FAILED[code], code, ...(captcha && { captcha }) }, 401);
      };

      const attempt = await recordAttempt(db, name, ip);
      if (await isBlocked(db, attempt, name, ip)) {
        await discardAttempt(db, attempt);
        return c.json({ error: TOO_MANY }, 429);
      }
      await purgeOldAttempts(db);
      await purgeExpiredSessions(db);
      if (await captchaRequired(db, attempt, name, ip)) {
        if (!captchaId || !captcha) {
          // Chưa kiểm mật khẩu nên không phải một lần dò.
          await discardAttempt(db, attempt);
          return refuse('captcha-needed');
        }
        if (!(await useCaptcha(db, captchaId, captcha))) return refuse('captcha');
      }
      const user = await verifyCredentials(db, normalizeUsername(username), password);
      if (!user) return refuse('credentials');
      if (user === 'inactive') return refuse('inactive');
      await markSuccess(db, attempt, name, ip);
      setCookie(c, SESSION_COOKIE, await createSession(db, user.id), {
        path: '/',
        secure: true,
        httpOnly: true,
        sameSite: 'Lax',
        maxAge: SESSION_MAX_SECONDS,
      });
      return c.json({ user });
    });
  });

  routes.post('/password/check', sameOriginJson, limitBody(MAX_LOGIN_BYTES), async (c) => {
    const input = currentOnly.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: INVALID }, 400);
    const result = await withDb((db) => checkCurrent(db, c.get('user'), ipOf(c.req.raw), input.data.password));
    if (result === 'blocked') return c.json({ error: TOO_MANY }, 429);
    // 400, không phải 401: phiên vẫn còn.
    if (result === 'wrong') return c.json({ error: WRONG_CURRENT }, 400);
    return c.body(null, 204);
  });

  routes.post('/password', sameOriginJson, limitBody(MAX_LOGIN_BYTES), async (c) => {
    const input = passwordChange.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: INVALID }, 400);
    const { current, password } = input.data;
    const user = c.get('user');
    return withDb(async (db) => {
      const result = await checkCurrent(db, user, ipOf(c.req.raw), current);
      if (result === 'blocked') return c.json({ error: TOO_MANY }, 429);
      if (result === 'wrong') return c.json({ error: WRONG_CURRENT }, 400);
      const problem = password === current ? SAME_PASSWORD : passwordProblem(password);
      if (problem) return c.json({ error: problem }, 400);
      await changePassword(db, user.id, password);
      logEvent('auth', `user ${user.id} đổi mật khẩu`);
      return c.body(null, 204);
    });
  });

  routes.post('/logout', sameOriginJson, async (c) => {
    await withDb((db) => deleteSession(db, c.get('token')));
    deleteCookie(c, SESSION_COOKIE, { path: '/', secure: true });
    return c.body(null, 204);
  });

  routes.get('/me', (c) => c.json({ user: c.get('user') }));

  return routes;
}
