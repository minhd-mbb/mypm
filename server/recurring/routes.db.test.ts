import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { RecurringTask, Rule } from '../../src/modules/projects/domain/recurrence';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { createApp } from '../app';
import { SESSION_COOKIE } from '../auth/routes';
import { createSession } from '../auth/sessions';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { signedIn, TEST_ORIGIN } from '../test/session';
import { RuleError } from '../write/policy';
import { mark } from './store';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => 'local' });
let me: Awaited<ReturnType<typeof signedIn>>;

beforeAll(() => runMigrations(db));
beforeEach(async () => {
  await sql`truncate auth_app.users cascade`;
  await seedDatabase(db, createSeed(), { reset: true });
  me = await signedIn(db);
});
afterAll(async () => {
  await sql`truncate auth_app.users cascade`;
  await connection.close();
});

const rule: Rule = { unit: 'week', every: 1, monthMode: 'date', weekday: 3, nth: 1 };
/** Hằng 2025-01-01 là thứ Tư: các thứ Tư sau đó đều là lần xuất hiện, đều ở quá khứ. */
const task = (patch: Partial<RecurringTask> = {}): RecurringTask => ({
  id: 'n-viec1',
  name: 'Báo cáo tuần',
  abbr: 'BCT',
  status: 'todo',
  assignee: 'An',
  description: 'Gửi trước 17:00',
  start: '2025-01-01',
  end: null,
  rule,
  itemId: 's1',
  ...patch,
});
const req = (method: string, path: string, who = me, body?: unknown) =>
  app.request(path, {
    method,
    headers: { ...who, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const create = (patch: Partial<RecurringTask> = {}, who = me) => req('POST', '/api/recurring', who, task(patch));
const list = async (from = '2025-01-01', to = '2025-02-28', who = me) =>
  (await (await req('GET', `/api/recurring?from=${from}&to=${to}`, who)).json()) as {
    tasks: RecurringTask[];
    marks: Record<string, string[]>;
  };
const putMark = (date: string, id = 'n-viec1', who = me) => req('PUT', `/api/recurring/${id}/marks/${date}`, who);
const delMark = (date: string, id = 'n-viec1', who = me) => req('DELETE', `/api/recurring/${id}/marks/${date}`, who);
const marksInDb = async () => (await sql`select count(*)::int as n from recurring_marks`)[0].n as number;
/** Người dùng thứ hai (ứng dụng hiện chỉ cho tạo một tài khoản nên thêm thẳng vào bảng). */
const other = async () => {
  const [user] = await sql`insert into auth_app.users (username, password_hash, role) values ('nguoi-khac', 'x', 'superadmin') returning id`;
  return { cookie: `${SESSION_COOKIE}=${await createSession(db, user.id as string)}`, origin: TEST_ORIGIN };
};
const utcDay = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

describe('tạo, đọc, sửa, xóa', () => {
  it('tạo rồi đọc lại đủ trường, chữ đặc biệt giữ nguyên', async () => {
    const description = `Ghi chú “đặc biệt” — nháy ' và " cùng \\ ; '); drop table items; --`;
    const response = await create({ description, end: '2025-12-31', abbr: ' BCT ', name: '  Báo cáo tuần ' });
    expect(response.status).toBe(201);
    const { task: created } = (await response.json()) as { task: RecurringTask };
    expect(created).toEqual(task({ description, end: '2025-12-31' }));
    expect((await list()).tasks).toEqual([created]);
  });

  it('gửi lại cùng mã thì không tạo trùng, trả bản đã có', async () => {
    await create();
    const again = await create({ name: 'Tên khác' });
    expect(again.status).toBe(200);
    expect(((await again.json()) as { task: RecurringTask }).task.name).toBe('Báo cáo tuần');
    expect((await list()).tasks).toHaveLength(1);
  });

  it('mã đã là của người khác thì 409', async () => {
    await create({}, await other());
    const response = await create();
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'Mã việc đã được dùng.' });
  });

  it('sửa một phần, các trường khác giữ nguyên; luật thay nguyên khối', async () => {
    await create();
    const response = await req('PATCH', '/api/recurring/n-viec1', me, {
      name: 'Báo cáo tháng',
      rule: { ...rule, unit: 'month', every: 2 },
    });
    expect(response.status).toBe(200);
    const { task: updated } = (await response.json()) as { task: RecurringTask };
    expect(updated).toEqual(task({ name: 'Báo cáo tháng', rule: { ...rule, unit: 'month', every: 2 } }));
  });

  it('sửa làm ngày kết thúc trước ngày bắt đầu thì 409', async () => {
    await create();
    const response = await req('PATCH', '/api/recurring/n-viec1', me, { end: '2024-12-31' });
    expect(response.status).toBe(409);
  });

  it('sửa việc không còn thì 409', async () => {
    expect((await req('PATCH', '/api/recurring/n-khong-co', me, { name: 'a' })).status).toBe(409);
  });

  it('xóa: 204, kéo theo dấu; xóa việc đã mất cũng 204', async () => {
    await create();
    await putMark('2025-01-08');
    expect((await req('DELETE', '/api/recurring/n-viec1')).status).toBe(204);
    expect((await list()).tasks).toEqual([]);
    expect(await marksInDb()).toBe(0);
    expect((await req('DELETE', '/api/recurring/n-viec1')).status).toBe(204);
  });
});

describe('GET /api/recurring', () => {
  it('trả mọi việc của mình và chỉ các dấu trong khoảng', async () => {
    await create();
    await putMark('2025-01-08');
    await putMark('2025-01-22');
    await putMark('2025-03-05');
    const { tasks, marks } = await list('2025-01-01', '2025-01-31');
    expect(tasks.map((t) => t.id)).toEqual(['n-viec1']);
    expect(marks).toEqual({ 'n-viec1': ['2025-01-08', '2025-01-22'] });
  });

  it('việc chưa có dấu thì không có khóa trong marks', async () => {
    await create();
    expect((await list()).marks).toEqual({});
  });
});

describe('đánh dấu một lần xuất hiện', () => {
  it('đúng lần xuất hiện: 204, đọc lại thấy; đánh dấu lần hai vẫn 204 và không trùng', async () => {
    await create();
    expect((await putMark('2025-01-08')).status).toBe(204);
    expect((await putMark('2025-01-08')).status).toBe(204);
    expect((await list()).marks).toEqual({ 'n-viec1': ['2025-01-08'] });
    expect(await marksInDb()).toBe(1);
  });

  it('bỏ đánh dấu: 204 và mất; bỏ lần chưa đánh dấu cũng 204', async () => {
    await create();
    await putMark('2025-01-08');
    expect((await delMark('2025-01-08')).status).toBe(204);
    expect((await delMark('2025-01-15')).status).toBe(204);
    expect(await marksInDb()).toBe(0);
  });

  it.each([
    ['ngày không phải lần xuất hiện', {}, '2025-01-09'],
    ['ngày ở tương lai', { start: '2025-01-01', rule: { ...rule, unit: 'day' } }, '2099-01-01'],
    ['ngày trước ngày bắt đầu', {}, '2024-12-25'],
    ['ngày sau ngày kết thúc', { end: '2025-02-01' }, '2025-02-05'],
  ] as const)('%s thì 409, không ghi gì', async (_, patch, date) => {
    await create(patch as Partial<RecurringTask>);
    expect((await putMark(date)).status).toBe(409);
    expect(await marksInDb()).toBe(0);
  });

  it('hôm nay (UTC) và ngày mai (UTC) đánh dấu được, hai ngày sau thì không', async () => {
    await create({ rule: { ...rule, unit: 'day' } });
    expect((await putMark(utcDay(0))).status).toBe(204);
    expect((await putMark(utcDay(1))).status).toBe(204);
    expect((await putMark(utcDay(2))).status).toBe(409);
  });

  it('việc Done vẫn đánh dấu được các lần đã qua', async () => {
    await create({ status: 'done' });
    expect((await putMark('2025-01-08')).status).toBe(204);
  });

  it('việc không còn thì 409', async () => {
    expect((await putMark('2025-01-08', 'n-khong-co')).status).toBe(409);
  });
});

describe('trường hợp biên', () => {
  it('mã việc trùng tên thuộc tính của Object (constructor) vẫn tạo, đánh dấu, đọc được', async () => {
    expect((await create({ id: 'constructor' })).status).toBe(201);
    expect((await putMark('2025-01-01', 'constructor')).status).toBe(204);
    const response = await req('GET', '/api/recurring?from=2025-01-01&to=2025-02-28');
    expect(response.status).toBe(200);
    const { marks } = (await response.json()) as { marks: Record<string, string[]> };
    expect(Object.hasOwn(marks, 'constructor') && marks['constructor']).toEqual(['2025-01-01']);
  });

  it('việc bị xóa ngay giữa lúc đánh dấu thì 409 (RuleError), không phải lỗi 500 của khóa ngoại', async () => {
    await create();
    const [{ id: userId }] = await sql`select id from auth_app.users limit 1`;
    const racing = new Proxy(db, {
      get(target, prop, receiver) {
        if (prop !== 'insert') return Reflect.get(target, prop, receiver);
        return (table: Parameters<typeof db.insert>[0]) => ({
          values: (value: never) => ({
            onConflictDoNothing: async () => {
              await sql`delete from recurring_tasks`;
              return db.insert(table).values(value).onConflictDoNothing();
            },
          }),
        });
      },
    });
    await expect(mark(racing, userId as string, 'n-viec1', '2025-01-01', utcDay(1))).rejects.toBeInstanceOf(RuleError);
  });
});

describe('việc của người khác', () => {
  it('không đọc, sửa, xóa, đánh dấu được', async () => {
    await create();
    const stranger = await other();
    expect((await list('2025-01-01', '2025-02-28', stranger)).tasks).toEqual([]);
    expect((await req('PATCH', '/api/recurring/n-viec1', stranger, { name: 'Phá' })).status).toBe(409);
    expect((await putMark('2025-01-08', 'n-viec1', stranger)).status).toBe(409);
    expect((await req('DELETE', '/api/recurring/n-viec1', stranger)).status).toBe(204);
    expect((await delMark('2025-01-08', 'n-viec1', stranger)).status).toBe(204);
    const mine = await list();
    expect(mine.tasks).toHaveLength(1);
    expect(mine.tasks[0].name).toBe('Báo cáo tuần');
  });

  it('không bỏ được dấu của người khác', async () => {
    await create();
    await putMark('2025-01-08');
    await delMark('2025-01-08', 'n-viec1', await other());
    expect(await marksInDb()).toBe(1);
  });
});

describe('sửa luật khi đã có dấu', () => {
  it('dấu cũ còn trong bảng khi ngày không còn là lần xuất hiện, hiện lại nếu luật đổi lại', async () => {
    await create();
    await putMark('2025-01-08');
    await req('PATCH', '/api/recurring/n-viec1', me, { rule: { ...rule, every: 2 } });
    expect(await marksInDb()).toBe(1);
    // Mỗi 2 tuần từ 2025-01-01: 01-01, 01-15… nên 01-08 không còn là lần xuất hiện nhưng dấu vẫn đọc được từ bảng.
    expect((await list('2025-01-01', '2025-01-31')).marks['n-viec1']).toEqual(['2025-01-08']);
    await req('PATCH', '/api/recurring/n-viec1', me, { rule });
    expect((await list('2025-01-01', '2025-01-31')).marks['n-viec1']).toEqual(['2025-01-08']);
  });
});

describe('gán vào Space hoặc Project', () => {
  const NO_TARGET = { error: 'Không gán được vào mục này.' };
  const items = createSeed();
  const EPIC = Object.values(items).find((item) => item.parentId === 's1-p1')!.id;
  /** User thường được gán một Project: `s1` chỉ là khung. */
  const member = async (grants: string[]) => {
    const [user] = await sql`insert into auth_app.users (username, password_hash, role) values ('thanh-vien', 'x', 'user') returning id`;
    for (const item of grants) await sql`insert into auth_app.grants (user_id, item_id) values (${user.id}, ${item})`;
    const who = { cookie: `${SESSION_COOKIE}=${await createSession(db, user.id as string)}`, origin: TEST_ORIGIN };
    return { id: user.id as string, who };
  };
  const refused = async (response: Response) => {
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual(NO_TARGET);
  };

  it('tạo thiếu hoặc rỗng mục gán thì 400', async () => {
    const { itemId: _, ...without } = task();
    expect((await req('POST', '/api/recurring', me, without)).status).toBe(400);
    expect((await create({ itemId: null })).status).toBe(400);
  });

  it('đọc lại có mục gán; đổi sang Project được', async () => {
    await create();
    expect((await list()).tasks[0].itemId).toBe('s1');
    expect((await req('PATCH', '/api/recurring/n-viec1', me, { itemId: 's1-p2' })).status).toBe(200);
    expect((await list()).tasks[0].itemId).toBe('s1-p2');
  });

  it('không nhận Epic và mã không tồn tại', async () => {
    await refused(await create({ itemId: EPIC }));
    await refused(await create({ itemId: 'khong-co' }));
    await create();
    await refused(await req('PATCH', '/api/recurring/n-viec1', me, { itemId: EPIC }));
  });

  it('chỉ gán được vào phần được cấp; Space khung thì không', async () => {
    const { who } = await member(['s1-p1']);
    await refused(await create({ itemId: 's1' }, who));
    await refused(await create({ itemId: 's1-p2' }, who));
    expect((await create({ itemId: 's1-p1' }, who)).status).toBe(201);
    await refused(await req('PATCH', '/api/recurring/n-viec1', who, { itemId: 's2' }));
  });

  it('giữ nguyên mục gán thì sửa được dù không còn được cấp', async () => {
    const { id, who } = await member(['s1']);
    await create({}, who);
    await sql`delete from auth_app.grants where user_id = ${id}`;
    expect((await req('PATCH', '/api/recurring/n-viec1', who, { name: 'Mới', itemId: 's1' })).status).toBe(200);
  });

  it('việc cũ chưa gán sửa được mà không cần gán', async () => {
    await create();
    await sql`update recurring_tasks set item_id = null`;
    expect((await req('PATCH', '/api/recurring/n-viec1', me, { name: 'Mới' })).status).toBe(200);
    expect((await list()).tasks[0].itemId).toBeNull();
  });

  it('xóa Project thì việc gán vào đó và dấu bị xóa theo, việc khác còn', async () => {
    await create({ itemId: 's1-p1' });
    await create({ id: 'n-viec2', itemId: 's2' });
    await putMark('2025-01-08');
    const response = await req('POST', '/api/changes', me, { changes: [{ op: 'delete', id: 's1-p1' }] });
    expect(response.status).toBe(200);
    expect((await list()).tasks.map((t) => t.id)).toEqual(['n-viec2']);
    expect(await marksInDb()).toBe(0);
  });
});
