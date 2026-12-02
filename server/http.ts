/** Chốt kiểm request dùng chung cho các route ghi. */
import type { MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';

const READ_METHODS = new Set(['GET', 'HEAD']);
const refused = { error: 'Không được phép.' };

/** Request không phải đọc thì phải đến từ đúng địa chỉ của ứng dụng. */
export const sameOrigin =
  (origin: string): MiddlewareHandler =>
  async (c, next) => {
    if (!READ_METHODS.has(c.req.method) && c.req.header('origin') !== origin) return c.json(refused, 403);
    await next();
  };

/**
 * Chốt thứ hai: trang khác không đặt được content-type JSON mà không hỏi trước (CORS không mở), và
 * trình duyệt tự gửi header `sec-fetch-site`.
 */
export const notCrossSite: MiddlewareHandler = async (c, next) => {
  const site = c.req.header('sec-fetch-site');
  if (site === 'cross-site' || site === 'same-site') return c.json(refused, 403);
  await next();
};

export const sameOriginJson: MiddlewareHandler = async (c, next) => {
  const site = c.req.header('sec-fetch-site');
  if (site === 'cross-site' || site === 'same-site') return c.json(refused, 403);
  if (!c.req.header('content-type')?.startsWith('application/json')) {
    return c.json({ error: 'Cần content-type application/json.' }, 415);
  }
  await next();
};

export const limitBody = (maxSize: number) =>
  bodyLimit({ maxSize, onError: (c) => c.json({ error: 'Gói quá lớn.' }, 413) });
