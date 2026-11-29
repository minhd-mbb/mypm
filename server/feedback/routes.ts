/** Đọc và lưu feedback của người đang đăng nhập. Người dùng lấy từ phiên, không từ request. */
import { Hono } from 'hono';
import { z } from 'zod';
import type { AuthDeps, AuthEnv } from '../auth/routes';
import { limitBody, sameOriginJson } from '../http';
import { MAX_FEEDBACK_CHARS, readFeedback, writeFeedback } from './store';

/** Đủ cho nội dung dài nhất kể cả khi mỗi ký tự bị escape thành 6 byte. */
const MAX_BYTES = 130_000;

const input = z.strictObject({
  // PostgreSQL không nhận ký tự NUL.
  content: z
    .string()
    .max(MAX_FEEDBACK_CHARS)
    .refine((text) => !text.includes('\u0000')),
});

export function feedbackRoutes({ withDb }: Pick<AuthDeps, 'withDb'>) {
  const routes = new Hono<AuthEnv>();

  routes.get('/', async (c) => c.json(await withDb((db) => readFeedback(db, c.get('user').id))));

  routes.post('/', sameOriginJson, limitBody(MAX_BYTES), async (c) => {
    const body = input.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    return c.json(await withDb((db) => writeFeedback(db, c.get('user').id, body.data.content)));
  });

  return routes;
}
