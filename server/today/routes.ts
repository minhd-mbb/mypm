/** Đánh dấu Today. Người dùng lấy từ phiên, chỉ đọc và ghi dấu của chính mình. */
import { Hono } from 'hono';
import { z } from 'zod';
import { MAX_TODAY_MARKS } from '../../src/modules/projects/domain/today';
import { isItemId } from '../../src/modules/projects/domain/validate';
import type { AuthDeps, AuthEnv } from '../auth/routes';
import { notCrossSite } from '../http';
import { actorOf } from '../write/access';
import { list, mark, reorder, unmark } from './store';

const invalid = { error: 'Dữ liệu gửi lên không hợp lệ.' };
const itemId = z.string().refine(isItemId);
const orderBody = z.strictObject({
  itemIds: z
    .array(itemId)
    .min(1)
    .max(MAX_TODAY_MARKS)
    .refine((ids) => new Set(ids).size === ids.length),
});

export function todayRoutes({ withDb }: Pick<AuthDeps, 'withDb'>) {
  const routes = new Hono<AuthEnv>();

  routes.get('/', async (c) => {
    const actor = actorOf(c.get('user'));
    return c.json({ itemIds: await withDb((db) => list(db, actor)) });
  });

  // Đứng trước `/:id` để `order` không bị coi là mã mục.
  routes.put('/order', notCrossSite, async (c) => {
    const body = orderBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json(invalid, 400);
    await withDb((db) => reorder(db, c.get('user').id, body.data.itemIds));
    return c.body(null, 204);
  });

  routes.put('/:id', notCrossSite, async (c) => {
    const id = itemId.safeParse(c.req.param('id'));
    if (!id.success) return c.json(invalid, 400);
    const actor = actorOf(c.get('user'));
    await withDb((db) => mark(db, actor, id.data));
    return c.body(null, 204);
  });

  routes.delete('/:id', notCrossSite, async (c) => {
    const id = itemId.safeParse(c.req.param('id'));
    if (!id.success) return c.json(invalid, 400);
    await withDb((db) => unmark(db, c.get('user').id, id.data));
    return c.body(null, 204);
  });

  return routes;
}
