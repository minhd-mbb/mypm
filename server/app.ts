/**
 * API của MyPM. File này và mọi thứ nó import phải chạy được cả trên Node lẫn Cloudflare Workers:
 * không dùng API riêng của Node. Cách mở kết nối database do nơi chạy cung cấp qua `withDb`.
 */
import { sql } from 'drizzle-orm';
import { Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { DbTarget } from './config';
import type { Database } from './db/client';
import { readItemsJson } from './read/items';
import { applyChanges } from './write/apply';
import { createItem } from './write/create';
import { RuleError } from './write/policy';
import { parseChangeSet, parseNewItem } from './write/schema';

/** Đủ cho một gói thay đổi bình thường; gói lớn hơn bị từ chối trước khi phân tích. */
const MAX_BODY_BYTES = 2_000_000;

export interface AppDeps {
  target: DbTarget;
  withDb: <T>(run: (db: Database) => Promise<T>) => Promise<T>;
}

/** Ghi loại lỗi và lý do để gỡ lỗi, che chuỗi kết nối vì chứa mật khẩu. */
function logError(where: string, error: unknown) {
  const { name, message, code } = error as Error & { code?: string };
  console.error(where, code ?? name, String(message).replace(/postgres(ql)?:\/\/\S+/gi, '[chuỗi kết nối]'));
}

/**
 * Chỉ trang của chính ứng dụng được ghi. Trang khác không đặt được content-type JSON mà không hỏi
 * trước (CORS không mở), và trình duyệt tự gửi header `sec-fetch-site`.
 */
const sameOriginJson: MiddlewareHandler = async (c, next) => {
  const site = c.req.header('sec-fetch-site');
  if (site === 'cross-site' || site === 'same-site') return c.json({ error: 'Không được phép.' }, 403);
  if (!c.req.header('content-type')?.startsWith('application/json')) {
    return c.json({ error: 'Cần content-type application/json.' }, 415);
  }
  await next();
};

export function createApp({ target, withDb }: AppDeps) {
  const app = new Hono().basePath('/api');

  app.use('*', async (c, next) => {
    await next();
    c.header('cache-control', 'no-store');
    c.header('x-content-type-options', 'nosniff');
  });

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
    const items = await withDb(readItemsJson);
    return c.body(`{"items":${items}}`, 200, { 'content-type': 'application/json; charset=utf-8' });
  });

  const limitBody = bodyLimit({ maxSize: MAX_BODY_BYTES, onError: (c) => c.json({ error: 'Gói quá lớn.' }, 413) });

  app.post('/items', sameOriginJson, limitBody, async (c) => {
    const input = parseNewItem(await c.req.json().catch(() => null));
    if (!input) return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    return c.json({ item: await withDb((db) => createItem(db, input)) }, 201);
  });

  app.post(
    '/changes',
    sameOriginJson,
    limitBody,
    async (c) => {
      const changes = parseChangeSet(await c.req.json().catch(() => null));
      if (!changes) return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
      return c.json(await withDb((db) => applyChanges(db, changes)));
    },
  );

  app.notFound((c) => c.json({ error: 'Không tìm thấy.' }, 404));
  app.onError((error, c) => {
    if (error instanceof RuleError) return c.json({ error: error.message }, 409);
    logError('api', error);
    return c.json({ error: 'Lỗi máy chủ.' }, 500);
  });

  return app;
}
