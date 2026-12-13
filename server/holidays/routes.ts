/** Ngày lễ. Người đã đăng nhập đọc được (để xuất file); chỉ Superadmin thêm, xóa. */
import { asc, eq, sql } from 'drizzle-orm';
import { Hono, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { holidayDates, MAX_HOLIDAY_NAME } from '../../src/modules/projects/domain/holidays';
import { isDate } from '../../src/modules/projects/domain/validate';
import type { AuthDeps, AuthEnv } from '../auth/routes';
import { holidays } from '../db/schema';
import { limitBody, notCrossSite, sameOriginJson } from '../http';
import { logEvent } from '../log';

const MAX_BODY_BYTES = 2_000;
/** Đủ cho hàng chục năm. */
const MAX_ROWS = 2_000;
const invalid = { error: 'Dữ liệu gửi lên không hợp lệ.' };

const date = z.string().refine(isDate);
const input = z.strictObject({
  from: date,
  to: date,
  // PostgreSQL không lưu được ký tự NUL.
  name: z
    .string()
    .max(MAX_HOLIDAY_NAME * 2)
    .refine((value) => !value.includes('\u0000'))
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(MAX_HOLIDAY_NAME)),
});

const superadmin: MiddlewareHandler<AuthEnv> = async (c, next) => {
  if (c.get('user').role !== 'superadmin') return c.json({ error: 'Không tìm thấy.' }, 404);
  await next();
};

export function holidayRoutes({ withDb }: Pick<AuthDeps, 'withDb'>) {
  const routes = new Hono<AuthEnv>();

  routes.get('/', async (c) => {
    const rows = await withDb((db) =>
      db.select({ date: holidays.date, name: holidays.name }).from(holidays).orderBy(asc(holidays.date)).limit(MAX_ROWS),
    );
    return c.json({ holidays: rows });
  });

  routes.post('/', superadmin, sameOriginJson, limitBody(MAX_BODY_BYTES), async (c) => {
    const body = input.safeParse(await c.req.json().catch(() => null));
    const days = body.success ? holidayDates(body.data.from, body.data.to) : [];
    if (!body.success || days.length === 0) return c.json(invalid, 400);
    const { name } = body.data;
    await withDb((db) =>
      db
        .insert(holidays)
        .values(days.map((day) => ({ date: day, name })))
        .onConflictDoUpdate({ target: holidays.date, set: { name: sql`excluded.name` } }),
    );
    logEvent('holidays', `${c.get('user').id} thêm ${days.length} ngày từ ${days[0]}`);
    return c.json({ holidays: days.map((day) => ({ date: day, name })) });
  });

  routes.delete('/:date', superadmin, notCrossSite, async (c) => {
    const day = date.safeParse(c.req.param('date'));
    if (!day.success) return c.json(invalid, 400);
    await withDb((db) => db.delete(holidays).where(eq(holidays.date, day.data)));
    logEvent('holidays', `${c.get('user').id} xóa ngày ${day.data}`);
    return c.body(null, 204);
  });

  return routes;
}
