/**
 * API của MyPM. File này và mọi thứ nó import phải chạy được cả trên Node lẫn Cloudflare Workers:
 * không dùng API riêng của Node. Cách mở kết nối database do nơi chạy cung cấp qua `withDb`.
 */
import { sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { requireModule } from './auth/modules';
import { authRoutes, requireUser, type AuthDeps, type AuthEnv } from './auth/routes';
import type { DbTarget } from './config';
import { checkinRoutes } from './checkin/routes';
import { feedbackRoutes } from './feedback/routes';
import { holidayRoutes } from './holidays/routes';
import { limitBody, sameOrigin, sameOriginJson } from './http';
import { mindmapRoutes } from './mindmaps/routes';
import { noteRoutes } from './notes/routes';
import { logError } from './log';
import { todayRoutes } from './today/routes';
import { recurringRoutes } from './recurring/routes';
import { readItemsJson } from './read/items';
import { actorOf } from './write/access';
import { applyChanges } from './write/apply';
import { createBatch, createItem } from './write/create';
import { RuleError } from './write/policy';
import { userRoutes } from './users/routes';
import { parseChangeSet, parseNewBatch, parseNewItem } from './write/schema';

/** Đủ cho một gói thay đổi bình thường; gói lớn hơn bị từ chối trước khi phân tích. */
const MAX_BODY_BYTES = 2_000_000;

export interface AppDeps extends AuthDeps {
  target: DbTarget;
  /** Địa chỉ web được phép gửi request ghi, ví dụ `http://localhost:5173`. */
  origin: string;
}

export function createApp({ target, withDb, origin, clientIp }: AppDeps) {
  const app = new Hono<AuthEnv>().basePath('/api');

  app.use('*', async (c, next) => {
    await next();
    c.header('cache-control', 'private, no-store');
    c.header('x-content-type-options', 'nosniff');
  });
  app.use('*', sameOrigin(origin));
  app.use('*', requireUser({ withDb, clientIp }));
  app.use('*', requireModule);
  app.route('/auth', authRoutes({ withDb, clientIp }));
  app.route('/feedback', feedbackRoutes({ withDb }));
  app.route('/checkins', checkinRoutes({ withDb }));
  app.route('/recurring', recurringRoutes({ withDb }));
  app.route('/users', userRoutes({ withDb }));
  app.route('/holidays', holidayRoutes({ withDb }));
  app.route('/today', todayRoutes({ withDb }));
  app.route('/mindmaps', mindmapRoutes({ withDb }));
  app.route('/notes', noteRoutes({ withDb }));

  app.get('/health', async (c) => {
    try {
      await withDb((db) => db.execute(sql`select 1`));
      return c.json({ ok: true, target });
    } catch (error) {
      logError('health', error);
      return c.json({ ok: false, target }, 503);
    }
  });

  app.get('/items', async (c) => {
    const actor = actorOf(c.get('user'));
    const items = await withDb((db) => readItemsJson(db, actor));
    return c.body(`{"items":${items}}`, 200, { 'content-type': 'application/json; charset=utf-8' });
  });

  const limit = limitBody(MAX_BODY_BYTES);

  app.post('/items', sameOriginJson, limit, async (c) => {
    const input = parseNewItem(await c.req.json().catch(() => null));
    if (!input) return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    const actor = actorOf(c.get('user'));
    return c.json({ item: await withDb((db) => createItem(db, actor, input)) }, 201);
  });

  app.post('/items/batch', sameOriginJson, limit, async (c) => {
    const batch = parseNewBatch(await c.req.json().catch(() => null));
    if (!batch) return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    const actor = actorOf(c.get('user'));
    return c.json({ items: await withDb((db) => createBatch(db, actor, batch)) }, 201);
  });

  app.post('/changes', sameOriginJson, limit, async (c) => {
    const changes = parseChangeSet(await c.req.json().catch(() => null));
    if (!changes) return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    const actor = actorOf(c.get('user'));
    return c.json(await withDb((db) => applyChanges(db, actor, changes)));
  });

  app.notFound((c) => c.json({ error: 'Không tìm thấy.' }, 404));
  app.onError((error, c) => {
    if (error instanceof RuleError) return c.json({ error: error.message }, 409);
    logError('api', error);
    return c.json({ error: 'Lỗi máy chủ.' }, 500);
  });

  return app;
}
