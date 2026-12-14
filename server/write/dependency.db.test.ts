/** Dependency: API giữ lịch, trạng thái và quyền của hai mục được nối, kiểm trên database thật. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { rankedSeed } from '../test/seed';
import { schedule } from '../../src/modules/projects/domain/dependency';
import type { Item, Items } from '../../src/modules/projects/domain/types';
import { diffItems } from '../../src/modules/projects/sync/diff';
import { createApp } from '../app';
import { SESSION_COOKIE } from '../auth/routes';
import { createSession } from '../auth/sessions';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { TEST_ORIGIN } from '../test/session';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => '192.0.2.1' });
const seed = rankedSeed();

/** Hai Task cuối nhánh khác nhau về Project, chưa làm. */
const FIRST = 's1-p1-e1-t1-u1';
const SECOND = 's1-p1-e1-t1-u2';
const PROJECTS = ['s1-p1', 's1-p2'];

const clean = () => sql`truncate auth_app.users, auth_app.sessions, checkins, recurring_tasks cascade`;

beforeAll(() => runMigrations(db));
beforeEach(async () => {
  await clean();
  await seedDatabase(db, seed, { reset: true });
});
afterAll(async () => {
  await clean();
  await connection.close();
});

async function as(role: string, grants: string[] = [], name = `nguoi-${role}`, on = app) {
  const [{ id }] = await sql`
    insert into auth_app.users (username, password_hash, role) values (${name}, 'x', ${role}) returning id`;
  for (const item of grants) await sql`insert into auth_app.grants (user_id, item_id) values (${id}, ${item})`;
  const cookie = `${SESSION_COOKIE}=${await createSession(db, id as string)}`;
  const call = (method: string, path: string, body?: unknown) =>
    on.request(path, {
      method,
      headers: { cookie, origin: TEST_ORIGIN, 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const items = async () => {
    const { items } = (await (await call('GET', '/api/items')).json()) as { items: (Item & { frame?: boolean })[] };
    return Object.fromEntries(items.map((item) => [item.id, item]));
  };
  const changes = (list: unknown[]) => call('POST', '/api/changes', { changes: list });
  const rename = (item: string, to = 'Tên mới') => changes([{ op: 'patch', id: item, fields: { name: to } }]);
  const create = (parentId: string | null, extra = {}) =>
    call('POST', '/api/items', {
      id: 'moi-1',
      parentId,
      name: 'Mới',
      description: '',
      start: '2026-09-01',
      end: '2026-09-02',
      status: 'todo',
      urgent: false,
      ...extra,
    });
  return { id: id as string, call, items, changes, rename, create };
}

const link = (to: string, from: string | null, extra = {}) => ({ op: 'patch', id: to, fields: { predecessorId: from, ...extra } });
const patch = (id: string, fields: object) => ({ op: 'patch', id, fields });
/** Hai mốc khớp lịch: mục sau bắt đầu đúng ngày mục trước kết thúc. */
const DATES = [patch(FIRST, { start: '2026-03-01', end: '2026-03-05', status: 'todo', progress: 0 }), patch(SECOND, { start: '2026-03-05', end: '2026-03-06', status: 'todo', progress: 0 })];

async function linked() {
  const boss = await as('superadmin');
  expect((await boss.changes(DATES)).status).toBe(200);
  expect((await boss.changes([link(SECOND, FIRST)])).status).toBe(200);
  return boss;
}
const error = async (response: Response) => {
  expect(response.status).toBe(409);
  return ((await response.json()) as { error: string }).error;
};

describe('Dependency qua API', () => {
  it('nối, đọc lại và bỏ nối', async () => {
    const boss = await linked();
    expect((await boss.items())[SECOND].predecessorId).toBe(FIRST);
    expect((await boss.changes([link(SECOND, null)])).status).toBe(200);
    expect((await boss.items())[SECOND]).not.toHaveProperty('predecessorId');
  });

  it('không nối khác cấp, không hai mục sau', async () => {
    const boss = await linked();
    expect(await error(await boss.changes([link('s1-p1-e1-t2', FIRST)]))).toMatch(/cùng cấp|đã có mục sau/);
    expect(await error(await boss.changes([link('s1-p1-e1-t1-u3', FIRST)]))).toMatch(/đã có mục sau/);
  });

  it('đổi ngày mục trước phải đi kèm dời mục sau', async () => {
    const boss = await linked();
    expect(await error(await boss.changes([patch(FIRST, { end: '2026-03-08' })]))).toMatch(/Ngày bắt đầu/);
    const both = [patch(FIRST, { end: '2026-03-08' }), patch(SECOND, { start: '2026-03-08', end: '2026-03-09' })];
    expect((await boss.changes(both)).status).toBe(200);
  });

  it('mục sau bị chặn tới khi mục trước xong', async () => {
    const boss = await linked();
    expect(await error(await boss.changes([patch(SECOND, { status: 'in_progress' })]))).toMatch(/hoàn thành/);
    expect((await boss.changes([patch(FIRST, { status: 'done' })])).status).toBe(200);
    expect((await boss.changes([patch(SECOND, { status: 'in_progress' })])).status).toBe(200);
  });

  it('không tạo mục đang làm dưới mục bị chặn', async () => {
    const boss = await as('superadmin');
    const [from, to] = ['s1-p1-e1-t1', 's1-p1-e1-t2'];
    const before: Items = await boss.items();
    const after: Items = { ...before, [to]: { ...before[to], predecessorId: from } };
    for (const item of Object.values(before)) {
      if (item.parentId === from || item.parentId === to) after[item.id] = { ...item, status: 'todo', progress: 0 };
    }
    // Như giao diện: tính lịch rồi gửi phần khác biệt.
    expect((await boss.changes(diffItems(before, schedule(after)))).status).toBe(200);
    const start = (await boss.items())[from].end!;
    const lastDay = Object.values(await boss.items()).filter((i) => i.parentId === from).map((i) => i.end!).sort().at(-1)!;
    const refusedCreate = await boss.create(to, { start: lastDay, end: lastDay, status: 'in_progress' });
    expect(await error(refusedCreate)).toMatch(/hoàn thành/);
    expect(start).toBeDefined();
  });

  it('xóa mục trước thì mất kết nối', async () => {
    const boss = await linked();
    expect((await boss.changes([{ op: 'delete', id: FIRST }])).status).toBe(200);
    expect((await boss.items())[SECOND]).not.toHaveProperty('predecessorId');
  });

  it('nối cần quyền sửa cả hai mục', async () => {
    const boss = await as('superadmin');
    const other = 's1-p2-e1-t1-u1';
    await boss.changes([DATES[0], patch(other, { start: '2026-03-05', end: '2026-03-06', status: 'todo', progress: 0 })]);
    const half = await as('admin', ['s1-p2']);
    expect((await half.changes([link(other, FIRST)])).status).toBe(409);
    expect((await boss.items())[other]).not.toHaveProperty('predecessorId');
    const both = await as('admin', PROJECTS, 'hai-project');
    expect((await both.changes([link(other, FIRST)])).status).toBe(200);
  });
});

describe('Dependency qua API: sau review', () => {
  it('bỏ nối rồi nối lại trong cùng một gói', async () => {
    const boss = await linked();
    const third = 's1-p1-e1-t1-u3';
    await boss.changes([patch(third, { start: '2026-03-05', end: '2026-03-06', status: 'todo', progress: 0 })]);
    expect((await boss.changes([link(third, FIRST), link(SECOND, null)])).status).toBe(200);
  });

  it('không lộ tên mục người gửi không xem được', async () => {
    const boss = await as('superadmin');
    const other = 's1-p2-e1-t1-u1';
    await boss.changes([DATES[0], patch(other, { start: '2026-03-05', end: '2026-03-06', status: 'todo', progress: 0 })]);
    expect((await boss.changes([link(other, FIRST)])).status).toBe(200);
    const hidden = (await boss.items())[FIRST].name;
    const half = await as('admin', ['s1-p2']);
    const reason = await error(await half.changes([patch(other, { status: 'in_progress' })]));
    expect(reason).toMatch(/không được xem/);
    expect(reason).not.toContain(hidden);
  });

  it('không chuyển cha thành vòng', async () => {
    const boss = await as('superadmin');
    const [x, y] = ['s1-p1-e1-t1', 's1-p1-e1-t2'];
    const day = { start: '2026-03-01', end: '2026-03-01', status: 'todo', progress: 0 };
    const all: Items = await boss.items();
    const leaves = Object.values(all).filter((i) => i.parentId === x || i.parentId === y);
    expect((await boss.changes(leaves.map((leaf) => patch(leaf.id, day)))).status).toBe(200);
    const moving = `${x}-u1`;
    expect((await boss.changes([link(y, x), link(`${x}-u2`, moving)])).status).toBe(200);
    expect(await error(await boss.changes([{ op: 'move', id: moving, parentId: y }]))).toMatch(/vòng/);
  });

  it('nối tới mục không còn tồn tại thì báo lỗi quy tắc, không phải lỗi máy chủ', async () => {
    const boss = await as('superadmin');
    // Một tab khác vừa xóa mục trước giữa lúc tab này mở và lưu.
    const response = await boss.changes([link(SECOND, 's1-p1-e1-t1-u99')]);
    expect(response.status).toBe(409);
    expect(await error(response)).toMatch(/Mục trước không còn tồn tại/);
    expect((await boss.items())[SECOND].predecessorId).toBeUndefined();
  });

  it('hai lượt nối cùng lúc không tạo được vòng', async () => {
    const boss = await as('superadmin');
    // Mỗi `createDb` giữ một kết nối: cần kết nối thứ hai để hai transaction thật sự chạy song song.
    const second = createDb(requireTestDatabaseUrl(process.env));
    const twin = createApp({ target: 'local', withDb: (run) => run(second.db), origin: TEST_ORIGIN, clientIp: () => '192.0.2.2' });
    const other = await as('superadmin', [], 'nguoi-hai', twin);
    const [x, y] = ['s1-p1-e1-t1', 's1-p1-e1-t2'];
    const day = { start: '2026-03-01', end: '2026-03-01', status: 'todo', progress: 0 };
    const all: Items = await boss.items();
    const leaves = Object.values(all).filter((i) => i.parentId === x || i.parentId === y);
    await boss.changes(leaves.map((leaf) => patch(leaf.id, day)));
    for (let turn = 0; turn < 5; turn++) {
      const both = await Promise.all([boss.changes([link(y, x)]), other.changes([link(`${x}-u1`, `${y}-u1`)])]);
      expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
      await sql`update items set predecessor_id = null`;
    }
    await second.close();
  });
});
