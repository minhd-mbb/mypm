/** Công việc lặp lại trên Lịch. Người dùng lấy từ phiên; mọi truy vấn chỉ thấy việc của chính họ. */
import { Hono } from 'hono';
import { z } from 'zod';
import { duration } from '../../src/shared/lib/dates';
import { MAX_ASSIGNEE_LENGTH, MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from '../../src/modules/projects/domain/changes';
import {
  MAX_ABBR_LENGTH,
  MAX_EVERY,
  MONTH_MODES,
  UNITS,
  type RecurringTask,
} from '../../src/modules/projects/domain/recurrence';
import { STATUSES } from '../../src/modules/projects/domain/types';
import { isDate, isFilledName, isItemId } from '../../src/modules/projects/domain/validate';
import type { AuthDeps, AuthEnv } from '../auth/routes';
import { limitBody, notCrossSite, sameOriginJson } from '../http';
import { actorOf, requireWrite } from '../write/access';
import { create, latestMarkDate, list, mark, remove, unmark, update } from './store';

/** Đủ cho mô tả dài nhất kể cả khi mỗi ký tự bị escape thành 6 byte. */
const MAX_BODY_BYTES = 70_000;
/** Khoảng ngày dài nhất của một lần đọc dấu. */
const MAX_RANGE_DAYS = 62;
const invalid = { error: 'Dữ liệu gửi lên không hợp lệ.' };

const id = z.string().refine(isItemId);
const date = z.string().refine(isDate);
/** PostgreSQL không lưu được ký tự NUL. */
const text = (max: number) => z.string().max(max).refine((value) => !value.includes('\u0000'));
const trimmed = (max: number) => text(max).transform((value) => value.trim());

const fields = {
  name: text(MAX_NAME_LENGTH).refine(isFilledName).transform((value) => value.trim()),
  // Cho phép gõ dư khoảng trắng; sau khi cắt phải còn 1–7 ký tự.
  abbr: text(MAX_ABBR_LENGTH * 4)
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(MAX_ABBR_LENGTH)),
  status: z.enum(STATUSES as [string, ...string[]]),
  assignee: trimmed(MAX_ASSIGNEE_LENGTH),
  description: text(MAX_DESCRIPTION_LENGTH),
  itemId: id,
  start: date,
  end: date.nullable(),
  rule: z.strictObject({
    unit: z.enum(UNITS as [string, ...string[]]),
    every: z.int().min(1).max(MAX_EVERY),
    monthMode: z.enum(MONTH_MODES as unknown as [string, ...string[]]),
    weekday: z.int().min(0).max(6),
    nth: z.int().min(1).max(5),
  }),
};

const endAfterStart = (value: { start?: string; end?: string | null }) =>
  value.start === undefined || value.end == null || value.end >= value.start;

const newTask = z.strictObject({ id, ...fields }).refine(endAfterStart);
const changes = z
  .strictObject({
    name: fields.name.optional(),
    abbr: fields.abbr.optional(),
    status: fields.status.optional(),
    assignee: fields.assignee.optional(),
    description: fields.description.optional(),
    start: fields.start.optional(),
    end: fields.end.optional(),
    itemId: fields.itemId.optional(),
    rule: fields.rule.optional(),
  })
  .refine((value) => Object.keys(value).length > 0)
  .refine(endAfterStart);

const range = z
  .strictObject({ from: date, to: date })
  .refine((value) => value.from <= value.to && duration(value.from, value.to) <= MAX_RANGE_DAYS);

export function recurringRoutes({ withDb }: Pick<AuthDeps, 'withDb'>) {
  const routes = new Hono<AuthEnv>();

  // Viewer chỉ đọc.
  routes.use('*', async (c, next) => {
    if (c.req.method !== 'GET') requireWrite(actorOf(c.get('user')));
    await next();
  });

  routes.get('/', async (c) => {
    const parsed = range.safeParse({ from: c.req.query('from'), to: c.req.query('to') });
    if (!parsed.success) return c.json(invalid, 400);
    return c.json(await withDb((db) => list(db, c.get('user').id, parsed.data.from, parsed.data.to)));
  });

  routes.post('/', sameOriginJson, limitBody(MAX_BODY_BYTES), async (c) => {
    const body = newTask.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json(invalid, 400);
    const result = await withDb((db) => create(db, actorOf(c.get('user')), body.data as unknown as RecurringTask));
    return c.json({ task: result.task }, result.created ? 201 : 200);
  });

  routes.patch('/:id', sameOriginJson, limitBody(MAX_BODY_BYTES), async (c) => {
    const taskId = id.safeParse(c.req.param('id'));
    const body = changes.safeParse(await c.req.json().catch(() => null));
    if (!taskId.success || !body.success) return c.json(invalid, 400);
    const task = await withDb((db) =>
      update(db, actorOf(c.get('user')), taskId.data, body.data as unknown as Partial<Omit<RecurringTask, 'id'>>),
    );
    return c.json({ task });
  });

  routes.delete('/:id', notCrossSite, async (c) => {
    const taskId = id.safeParse(c.req.param('id'));
    if (!taskId.success) return c.json(invalid, 400);
    await withDb((db) => remove(db, c.get('user').id, taskId.data));
    return c.body(null, 204);
  });

  routes.put('/:id/marks/:date', notCrossSite, async (c) => {
    const taskId = id.safeParse(c.req.param('id'));
    const day = date.safeParse(c.req.param('date'));
    if (!taskId.success || !day.success) return c.json(invalid, 400);
    await withDb((db) => mark(db, c.get('user').id, taskId.data, day.data, latestMarkDate()));
    return c.body(null, 204);
  });

  routes.delete('/:id/marks/:date', notCrossSite, async (c) => {
    const taskId = id.safeParse(c.req.param('id'));
    const day = date.safeParse(c.req.param('date'));
    if (!taskId.success || !day.success) return c.json(invalid, 400);
    await withDb((db) => unmark(db, c.get('user').id, taskId.data, day.data));
    return c.body(null, 204);
  });

  return routes;
}
