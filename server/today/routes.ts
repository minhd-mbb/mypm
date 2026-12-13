/** Đánh dấu Today. Người dùng lấy từ phiên, chỉ đọc và ghi dấu của chính mình. */
import { Hono } from 'hono';
import { z } from 'zod';
import { isItemId } from '../../src/modules/projects/domain/validate';
import type { AuthDeps, AuthEnv } from '../auth/routes';
import { notCrossSite } from '../http';
import { actorOf } from '../write/access';
import { list, mark, unmark } from './store';

const invalid = { error: 'Dữ liệu gửi lên không hợp lệ.' };
const itemId = z.string().refine(isItemId);

export function todayRoutes({ withDb }: Pick<AuthDeps, 'withDb'>) {
  const routes = new Hono<AuthEnv>();

  routes.get('/', async (c) => {
    const actor = actorOf(c.get('user'));
    return c.json({ itemIds: await withDb((db) => list(db, actor)) });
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
