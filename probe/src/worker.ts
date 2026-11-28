/**
 * MÃ THỬ, SẼ BỎ: đo CPU của Worker khi đọc và ghi PostgreSQL của Supabase qua Hyperdrive.
 * Chỉ chạm bảng `probe_items`.
 */
import { Hono, type Context } from 'hono';
import postgres from 'postgres';
import { parseChanges } from './changes';
import { chunkRange } from './chunk';

const ALL_ROWS_LIMIT = 10000;

type Env = { Bindings: { HYPERDRIVE: { connectionString: string }; PROBE_TOKEN: string } };

const app = new Hono<Env>();

app.use('*', async (c, next) => {
  const token = c.env.PROBE_TOKEN;
  if (!token || c.req.header('x-probe-token') !== token) return c.json({ error: 'unauthorized' }, 401);
  await next();
});

/** Mỗi request một kết nối, đóng sau khi đã trả lời. */
async function withDatabase<T>(c: Context<Env>, run: (sql: postgres.Sql) => Promise<T>): Promise<T> {
  // Theo tài liệu Hyperdrive: giữ prepared statement (không đặt prepare: false). Hyperdrive tự gộp
  // kết nối và mã hóa tới Supabase. fetch_types: false để không tốn thêm một truy vấn lúc nối.
  const sql = postgres(c.env.HYPERDRIVE.connectionString, { max: 5, fetch_types: false, connect_timeout: 10 });
  try {
    return await run(sql);
  } finally {
    c.executionCtx.waitUntil(sql.end({ timeout: 5 }));
  }
}

app.get('/read', (c) =>
  withDatabase(c, async (sql) => {
    const items = await sql`
      select id, type, parent_id, sort_order, name, description, start_date::text, end_date::text,
             status, urgent, code, no, last_child_no
      from probe_items
      order by id`;
    return c.json({ count: items.length, items });
  }),
);

/** Đọc một khoảng dòng theo cách thường: Worker nhận từng dòng rồi đóng gói JSON. */
app.get('/read-chunk', async (c) => {
  const range = chunkRange(c.req.query('project'));
  if (!range) return c.json({ error: 'invalid project' }, 400);
  return withDatabase(c, async (sql) => {
    const items = await sql`
      select id, type, parent_id, sort_order, name, description, start_date::text, end_date::text,
             status, urgent, code, no, last_child_no
      from probe_items
      where id between ${range[0]} and ${range[1]}
      order by id`;
    return c.json({ count: items.length, items });
  });
});

/** PostgreSQL đóng gói sẵn JSON; Worker chuyển nguyên chuỗi, không phân tích lại. */
async function readAsJson(c: Context<Env>, [first, last]: [number, number]) {
  return withDatabase(c, async (sql) => {
    const [row] = await sql<{ count: number; items: string }[]>`
      select count(*)::int as count, coalesce(json_agg(item order by item.id), '[]')::text as items
      from (
        select id, type, parent_id, sort_order, name, description, start_date, end_date,
               status, urgent, code, no, last_child_no
        from probe_items
        where id between ${first} and ${last}
      ) as item`;
    return c.body(`{"count":${row.count},"items":${row.items}}`, 200, { 'content-type': 'application/json' });
  });
}

app.get('/read-chunk-json', async (c) => {
  const range = chunkRange(c.req.query('project'));
  if (!range) return c.json({ error: 'invalid project' }, 400);
  return readAsJson(c, range);
});

/** Toàn bộ bảng, đóng gói tại database, để so với `/read`. */
app.get('/read-json', (c) => readAsJson(c, [1, ALL_ROWS_LIMIT]));

app.post('/write', async (c) => {
  const changes = parseChanges(await c.req.json().catch(() => null));
  if (!changes) return c.json({ error: 'invalid body' }, 400);
  // Một câu lệnh cho cả gói, để số truy vấn không tăng theo số thay đổi.
  return withDatabase(c, async (sql) => {
    const result = await sql`
      update probe_items as item
      set name = change.name, updated_at = now()
      from jsonb_to_recordset(${sql.json(changes.map(({ id, name }) => ({ id, name })))}::jsonb)
        as change(id integer, name text)
      where item.id = change.id`;
    return c.json({ updated: result.count });
  });
});

app.onError((error, c) => {
  // Ghi lý do để gỡ lỗi, che mọi chuỗi kết nối (có mật khẩu).
  const reason = error.message.replace(/postgres(ql)?:\/\/\S+/gi, '[chuỗi kết nối]');
  console.error('probe error', (error as { code?: string }).code ?? error.name, reason);
  return c.json({ error: 'internal error' }, 500);
});

export default app;
