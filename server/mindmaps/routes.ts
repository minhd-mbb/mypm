/** Free mindmap. Người dùng lấy từ phiên; bản vẽ của người khác trả như không tồn tại. */
import { Hono } from 'hono';
import { z } from 'zod';
import { isName, MAX_MAP_BYTES, parseNodes } from '../../src/modules/mindmaps/domain/doc';
import { isId } from '../../src/shared/lib/id';
import type { AuthDeps, AuthEnv } from '../auth/routes';
import { limitBody, notCrossSite, sameOriginJson } from '../http';
import { create, find, list, remove, save } from './store';

const invalid = { error: 'Dữ liệu gửi lên không hợp lệ.' };
const missing = { error: 'Không tìm thấy.' };
const STALE = 'Bản vẽ đã được sửa ở nơi khác.';

const name = z.custom<string>(isName);
const newBody = z.strictObject({ id: z.custom<string>(isId), name });
const saveBody = z.strictObject({ version: z.int().min(1), name, nodes: z.unknown() });

export function mindmapRoutes({ withDb }: Pick<AuthDeps, 'withDb'>) {
  const routes = new Hono<AuthEnv>();

  routes.get('/', async (c) => c.json({ maps: await withDb((db) => list(db, c.get('user').id)) }));

  routes.get('/:id', async (c) => {
    const id = c.req.param('id');
    const map = isId(id) ? await withDb((db) => find(db, c.get('user').id, id)) : undefined;
    return map ? c.json({ map }) : c.json(missing, 404);
  });

  routes.post('/', sameOriginJson, limitBody(MAX_MAP_BYTES), async (c) => {
    const body = newBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json(invalid, 400);
    const { map, created } = await withDb((db) => create(db, c.get('user').id, body.data.id, body.data.name));
    return c.json({ map }, created ? 201 : 200);
  });

  routes.put('/:id', sameOriginJson, limitBody(MAX_MAP_BYTES), async (c) => {
    const id = c.req.param('id');
    const body = saveBody.safeParse(await c.req.json().catch(() => null));
    const nodes = body.success ? parseNodes(body.data.nodes) : null;
    if (!isId(id) || !body.success || !nodes) return c.json(invalid, 400);
    const saved = await withDb((db) => save(db, c.get('user').id, id, { ...body.data, nodes }));
    if (saved === 'missing') return c.json(missing, 404);
    return saved === 'conflict' ? c.json({ error: STALE }, 409) : c.json(saved);
  });

  routes.delete('/:id', notCrossSite, async (c) => {
    const id = c.req.param('id');
    if (!isId(id)) return c.json(invalid, 400);
    await withDb((db) => remove(db, c.get('user').id, id));
    return c.body(null, 204);
  });

  return routes;
}
