/** Check-in công việc. Người dùng lấy từ phiên, giờ do database đặt. */
import { Hono } from 'hono';
import { z } from 'zod';
import { MAX_NOTE_LENGTH, REPORT_MAX_DAYS } from '../../src/modules/projects/domain/checkin';
import { isItemId } from '../../src/modules/projects/domain/validate';
import type { AuthDeps, AuthEnv } from '../auth/routes';
import { limitBody, notCrossSite, sameOriginJson } from '../http';
import { actorOf, requireWrite } from '../write/access';
import { add, history, range, remove, todayCounts } from './store';

const MAX_BODY_BYTES = 4096;
const HOUR_MS = 3_600_000;
const MAX_RANGE_MS = REPORT_MAX_DAYS * 24 * HOUR_MS;
/** `since` phải nằm trong khoảng này quanh hiện tại: chặn quét cả bảng. */
const SINCE_PAST_MS = 48 * HOUR_MS;
const SINCE_FUTURE_MS = 24 * HOUR_MS;
const invalid = { error: 'Dữ liệu gửi lên không hợp lệ.' };

const itemId = z.string().refine(isItemId);
const newCheckin = z.strictObject({
  itemId,
  // PostgreSQL không lưu được ký tự NUL.
  note: z
    .string()
    .max(MAX_NOTE_LENGTH)
    .refine((text) => !text.includes('\u0000'))
    .transform((text) => text.trim()),
});
const since = z.iso.datetime().transform((value) => new Date(value));
const period = z.object({ from: since, to: since });
const rowId = z.string().regex(/^[1-9]\d{0,15}$/).transform(Number).refine(Number.isSafeInteger);

export function checkinRoutes({ withDb }: Pick<AuthDeps, 'withDb'>) {
  const routes = new Hono<AuthEnv>();

  routes.get('/today', async (c) => {
    const parsed = since.safeParse(c.req.query('since'));
    const now = Date.now();
    if (!parsed.success || parsed.data.getTime() < now - SINCE_PAST_MS || parsed.data.getTime() > now + SINCE_FUTURE_MS) {
      return c.json(invalid, 400);
    }
    return c.json({ counts: await withDb((db) => todayCounts(db, c.get('user').id, parsed.data)) });
  });

  routes.get('/range', async (c) => {
    const parsed = period.safeParse({ from: c.req.query('from'), to: c.req.query('to') });
    if (!parsed.success) return c.json(invalid, 400);
    const { from, to } = parsed.data;
    const length = to.getTime() - from.getTime();
    if (length <= 0 || length > MAX_RANGE_MS) return c.json(invalid, 400);
    const actor = actorOf(c.get('user'));
    return c.json(await withDb((db) => range(db, actor, from, to)));
  });

  routes.get('/', async (c) => {
    const item = itemId.safeParse(c.req.query('item'));
    if (!item.success) return c.json(invalid, 400);
    const actor = actorOf(c.get('user'));
    return c.json(await withDb((db) => history(db, actor, item.data)));
  });

  routes.post('/', sameOriginJson, limitBody(MAX_BODY_BYTES), async (c) => {
    const body = newCheckin.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json(invalid, 400);
    const actor = actorOf(c.get('user'));
    const checkin = await withDb((db) => add(db, actor, body.data.itemId, body.data.note));
    return c.json({ checkin }, 201);
  });

  routes.delete('/:id', notCrossSite, async (c) => {
    const id = rowId.safeParse(c.req.param('id'));
    if (!id.success) return c.json(invalid, 400);
    requireWrite(actorOf(c.get('user')));
    await withDb((db) => remove(db, c.get('user').id, id.data));
    return c.body(null, 204);
  });

  return routes;
}
