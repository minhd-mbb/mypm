/** Phân quyền: người không phải Superadmin chỉ thấy và sửa được phần được gán, kiểm trên database thật. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createSeed } from '../../src/modules/projects/domain/seed';
import type { Item } from '../../src/modules/projects/domain/types';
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
const seed = createSeed();

const NO_RIGHT = 'Không có quyền thực hiện thao tác này.';
const childOf = (parentId: string) => Object.values(seed).find((item) => item.parentId === parentId)!.id;
// s1 có hai Project (s1-p1, s1-p2); s2 là Space khác.
const EPIC = childOf('s1-p1');
const TASK = childOf(EPIC);
const OTHER_EPIC = childOf('s1-p2');
const FAR_EPIC = childOf('s2-p1');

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

async function as(role: string, grants: string[] = [], name = `nguoi-${role}`) {
  const [{ id }] = await sql`
    insert into auth_app.users (username, password_hash, role) values (${name}, 'x', ${role}) returning id`;
  for (const item of grants) await sql`insert into auth_app.grants (user_id, item_id) values (${id}, ${item})`;
  const cookie = `${SESSION_COOKIE}=${await createSession(db, id as string)}`;
  const call = (method: string, path: string, body?: unknown) =>
    app.request(path, {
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

const nameOf = async (id: string) => (await sql`select name from items where id = ${id}`)[0]?.name as string | undefined;
const refused = async (response: Response, message = NO_RIGHT) => {
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: message });
};

describe('đọc', () => {
  it('Superadmin thấy tất cả, không cần gán', async () => {
    const items = await (await as('superadmin')).items();
    expect(Object.keys(items)).toHaveLength(Object.keys(seed).length);
  });

  it('chưa được gán gì thì không thấy gì', async () => {
    expect(await (await as('user')).items()).toEqual({});
  });

  it('gán Space thấy mọi Project trong đó, kể cả Project thêm sau', async () => {
    const user = await as('user', ['s1']);
    const items = await user.items();
    expect(Object.keys(items)).toEqual(expect.arrayContaining(['s1', 's1-p1', 's1-p2', EPIC, OTHER_EPIC]));
    expect(Object.keys(items).every((id) => id === 's1' || id.startsWith('s1-'))).toBe(true);
    expect(items.s1.frame).toBeUndefined();
    await sql`insert into items (id, type, parent_id, sort_order, name, start_date, end_date, status, code)
      values ('them-sau', 'project', 's1', 9000, 'Thêm sau', '2026-09-01', '2026-09-02', 'todo', 'THEMSAU')`;
    expect(await user.items()).toHaveProperty('them-sau');
  });

  it('gán Project: chỉ thấy Project đó, Space chỉ là khung không lộ thông tin', async () => {
    await sql`update items set description = 'bí mật', assignee = 'ai đó', urgent = true, last_child_no = 7 where id = 's1'`;
    const items = await (await as('viewer', ['s1-p1'])).items();
    expect(Object.keys(items).every((id) => id === 's1' || id === 's1-p1' || id.startsWith('s1-p1-'))).toBe(true);
    expect(items).toHaveProperty(EPIC);
    expect(items.s1).toMatchObject({ frame: true, name: seed.s1.name, code: seed.s1.code, description: '' });
    expect(items.s1).not.toHaveProperty('assignee');
    expect(items.s1).not.toHaveProperty('urgent');
    expect(items.s1).not.toHaveProperty('lastChildNo');
    expect(items['s1-p1'].frame).toBeUndefined();
  });
});

describe('ghi', () => {
  it('Viewer không ghi được gì', async () => {
    const viewer = await as('viewer', ['s1']);
    await refused(await viewer.rename(TASK));
    await refused(await viewer.create(EPIC));
    await refused(await viewer.changes([{ op: 'delete', id: TASK }]));
    expect(await nameOf(TASK)).toBe(seed[TASK].name);
  });

  it('mục không thấy trả giống mục không tồn tại', async () => {
    const user = await as('user', ['s1-p1']);
    const hidden = await user.rename(FAR_EPIC);
    const missing = await user.rename('khong-co');
    expect(hidden.status).toBe(409);
    expect(await hidden.json()).toEqual(await missing.json());
    await refused(await user.create(FAR_EPIC), 'Không thêm được mục dưới mục này.');
    // Xóa mục không thấy được coi như mục đã không còn: không làm gì.
    expect((await user.changes([{ op: 'delete', id: FAR_EPIC }])).status).toBe(200);
    expect(await nameOf(FAR_EPIC)).toBe(seed[FAR_EPIC].name);
  });

  it('User sửa, thêm, xóa từ Epic trở xuống và sửa thông tin Project', async () => {
    const user = await as('user', ['s1-p1']);
    expect((await user.rename('s1-p1')).status).toBe(200);
    expect((await user.rename(TASK)).status).toBe(200);
    expect((await user.create(EPIC)).status).toBe(201);
    expect((await user.changes([{ op: 'delete', id: TASK }])).status).toBe(200);
    expect(await nameOf(TASK)).toBeUndefined();
  });

  it('User không đụng được Space và không thêm, xóa Project', async () => {
    const user = await as('user', ['s1']);
    await refused(await user.rename('s1'));
    await refused(await user.create('s1', { code: 'MOI' }));
    await refused(await user.create(null, { code: 'MOI' }));
    await refused(await user.changes([{ op: 'delete', id: 's1-p1' }]));
  });

  it('Admin thêm, xóa Project trong Space được gán; không tạo, xóa Space', async () => {
    const admin = await as('admin', ['s1']);
    expect((await admin.create('s1', { code: 'MOI' })).status).toBe(201);
    expect((await admin.changes([{ op: 'delete', id: 's1-p2' }])).status).toBe(200);
    await refused(await admin.create(null, { id: 'moi-2', code: 'MOIKHAC' }));
    await refused(await admin.changes([{ op: 'delete', id: 's1' }]));
    await refused(await admin.rename('s1'));
    expect((await admin.changes([{ op: 'patch', id: 's1', fields: { end: '2027-01-01' } }])).status).toBe(200);
  });

  it('Admin chỉ được gán Project thì không xóa được Project và không thêm Project', async () => {
    const admin = await as('admin', ['s1-p1']);
    await refused(await admin.changes([{ op: 'delete', id: 's1-p1' }]));
    await refused(await admin.create('s1', { code: 'MOI' }));
    await refused(await admin.changes([{ op: 'patch', id: 's1', fields: { end: '2027-01-01' } }]));
  });

  it('chuyển mục cần quyền ở cả hai đầu', async () => {
    const user = await as('user', ['s1-p1']);
    await refused(await user.changes([{ op: 'move', id: EPIC, parentId: 's1-p2' }]), 'Không chuyển được mục sang cha này.');
    const both = await as('user', ['s1-p1', 's1-p2'], 'hai-project');
    expect((await both.changes([{ op: 'move', id: EPIC, parentId: 's1-p2' }])).status).toBe(200);
  });

  it('chuyển Project chỉ dành cho Admin được gán cả hai Space', async () => {
    const user = await as('user', ['s1', 's2']);
    await refused(await user.changes([{ op: 'move', id: 's1-p1', parentId: 's2' }]));
    const half = await as('admin', ['s1'], 'mot-space');
    await refused(await half.changes([{ op: 'move', id: 's1-p1', parentId: 's2' }]), 'Không chuyển được mục sang cha này.');
    const both = await as('admin', ['s1', 's2'], 'hai-space');
    expect((await both.changes([{ op: 'move', id: 's1-p1', parentId: 's2' }])).status).toBe(200);
  });

  it('gói trộn mục được và không được phép: không gì được ghi', async () => {
    const user = await as('user', ['s1-p1']);
    const response = await user.changes([
      { op: 'patch', id: TASK, fields: { name: 'Đã đổi' } },
      { op: 'patch', id: OTHER_EPIC, fields: { name: 'Đã đổi' } },
    ]);
    expect(response.status).toBe(409);
    expect(await nameOf(TASK)).toBe(seed[TASK].name);
  });

  it('thêm nhiều mục cũng bị kiểm quyền', async () => {
    const batch = { parentId: EPIC, items: [{ id: 'lo-1', parent: null, name: 'Lô', start: '2026-09-01', end: '2026-09-02' }] };
    const viewer = await as('viewer', ['s1-p1']);
    await refused(await viewer.call('POST', '/api/items/batch', batch));
    const other = await as('user', ['s2'], 'nguoi-s2');
    await refused(await other.call('POST', '/api/items/batch', batch), 'Không thêm nhiều mục dưới mục này được.');
    const user = await as('user', ['s1-p1']);
    expect((await user.call('POST', '/api/items/batch', batch)).status).toBe(201);
  });

  it('gỡ quyền có hiệu lực ngay ở request kế tiếp', async () => {
    const user = await as('user', ['s1-p1']);
    expect((await user.rename(TASK)).status).toBe(200);
    await sql`delete from auth_app.grants where user_id = ${user.id}`;
    expect((await user.rename(TASK, 'Lần hai')).status).toBe(409);
    expect(await user.items()).toEqual({});
  });
});

describe('check-in và việc lặp lại', () => {
  const task = {
    id: 'lap-1',
    name: 'Việc',
    abbr: 'V',
    status: 'todo',
    assignee: '',
    description: '',
    start: '2026-09-01',
    end: null,
    rule: { unit: 'day', every: 1, monthMode: 'date', weekday: 1, nth: 1 },
  };

  it('chỉ check-in được mục thấy được; Space khung không check-in được', async () => {
    const user = await as('user', ['s1-p1']);
    expect((await user.call('POST', '/api/checkins', { itemId: TASK, note: '' })).status).toBe(201);
    for (const itemId of [FAR_EPIC, 's1', 'khong-co']) {
      await refused(await user.call('POST', '/api/checkins', { itemId, note: '' }), 'Mục không còn tồn tại.');
    }
  });

  it('Viewer không check-in, không tạo việc lặp lại, vẫn đọc được', async () => {
    const viewer = await as('viewer', ['s1-p1']);
    await refused(await viewer.call('POST', '/api/checkins', { itemId: TASK, note: '' }));
    await refused(await viewer.call('DELETE', '/api/checkins/1'));
    await refused(await viewer.call('POST', '/api/recurring', task));
    await refused(await viewer.call('DELETE', '/api/recurring/lap-1'));
    expect((await viewer.call('GET', `/api/checkins?item=${TASK}`)).status).toBe(200);
    expect((await viewer.call('GET', '/api/recurring?from=2026-09-01&to=2026-09-07')).status).toBe(200);
  });

  it('mất quyền rồi thì không còn đọc được lịch sử check-in của mục đó', async () => {
    const user = await as('user', ['s1-p1']);
    await user.call('POST', '/api/checkins', { itemId: TASK, note: 'ghi chú' });
    await sql`delete from auth_app.grants where user_id = ${user.id}`;
    const history = await user.call('GET', `/api/checkins?item=${TASK}`);
    expect(await history.json()).toEqual({ rows: [], total: 0 });
  });
});
