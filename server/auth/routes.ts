/** Đăng nhập, đăng xuất và chốt kiểm phiên của mọi route. */
import { Hono, type MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import type { Database } from '../db/client';
import { limitBody, sameOriginJson } from '../http';
import { discardAttempt, isBlocked, markSuccess, purgeOldAttempts, recordAttempt } from './attempts';
import { MAX_USERNAME_CHARS, normalizeUsername } from './credentials';
import { ipKey } from './ip';
import { createSession, deleteSession, findSession, purgeExpiredSessions, SESSION_MAX_SECONDS } from './sessions';
import { isToken } from './token';
import { verifyCredentials, type User } from './users';

export const SESSION_COOKIE = '__Host-mypm_session';
const LOGIN_PATH = '/api/auth/login';
const MAX_LOGIN_BYTES = 4096;
const BAD_LOGIN = 'Tên đăng nhập hoặc mật khẩu không đúng.';
const TOO_MANY = 'Thử quá nhiều lần. Đợi 15 phút rồi thử lại.';

export type AuthEnv = { Variables: { user: User; token: string } };

export interface AuthDeps {
  withDb: <T>(run: (db: Database) => Promise<T>) => Promise<T>;
  /** Địa chỉ của máy gọi, theo cách nơi chạy biết được (Workers: header `CF-Connecting-IP`). */
  clientIp: (request: Request) => string;
}

/**
 * Mặc định chặn: mọi route cần phiên còn hiệu lực, trừ đăng nhập. Chưa đăng nhập thì trả 401 rỗng,
 * không cho biết route có tồn tại hay không.
 */
export const requireUser =
  ({ withDb }: AuthDeps): MiddlewareHandler<AuthEnv> =>
  async (c, next) => {
    if (c.req.method === 'POST' && c.req.path === LOGIN_PATH) return next();
    const token = getCookie(c, SESSION_COOKIE);
    if (!isToken(token)) return c.body(null, 401);
    const user = await withDb((db) => findSession(db, token));
    if (!user) return c.body(null, 401);
    c.set('user', user);
    c.set('token', token);
    await next();
  };

const credentials = z.strictObject({
  username: z.string().min(1).max(200),
  password: z.string().min(1).max(200),
});

/** Tên được ghi vào bảng lần thử: chữ thường, cắt ngắn, bỏ ký tự database không nhận. */
const attemptName = (raw: string) =>
  [...raw.trim().toLowerCase().replaceAll('\u0000', '')].slice(0, MAX_USERNAME_CHARS).join('');

export function authRoutes({ withDb, clientIp }: AuthDeps) {
  const routes = new Hono<AuthEnv>();

  routes.post('/login', sameOriginJson, limitBody(MAX_LOGIN_BYTES), async (c) => {
    const input = credentials.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    const { username, password } = input.data;
    const name = attemptName(username);
    const ip = ipKey(clientIp(c.req.raw));

    return withDb(async (db) => {
      const attempt = await recordAttempt(db, name, ip);
      if (await isBlocked(db, attempt, name, ip)) {
        await discardAttempt(db, attempt);
        return c.json({ error: TOO_MANY }, 429);
      }
      await purgeOldAttempts(db);
      await purgeExpiredSessions(db);
      const user = await verifyCredentials(db, normalizeUsername(username), password);
      if (!user) return c.json({ error: BAD_LOGIN }, 401);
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

  routes.post('/logout', sameOriginJson, async (c) => {
    await withDb((db) => deleteSession(db, c.get('token')));
    deleteCookie(c, SESSION_COOKIE, { path: '/', secure: true });
    return c.body(null, 204);
  });

  routes.get('/me', (c) => c.json({ user: c.get('user') }));

  return routes;
}
