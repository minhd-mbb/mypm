/** Thay đổi `create` trong `POST /api/changes` (thêm nhanh trên Mindmap), kiểm trên database thật. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Created } from '../../src/modules/projects/domain/changes';
import { createApp } from '../app';
import { SESSION_COOKIE } from '../auth/routes';
import { createSession } from '../auth/sessions';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { TEST_ORIGIN } from '../test/session';
import { rankedSeed } from '../test/seed';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => '192.0.2.1' });
const seed = rankedSeed();
const childOf = (parentId: string) => Object.values(seed).find((item) => item.parentId === parentId)!.id;
const EPIC = childOf('s1-p1');
const TASK = childOf(EPIC);
const SUB = childOf(TASK);
const FAR_TASK = childOf(childOf('s2-p1'));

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

async function as(role: string, grants: string[] = []) {
  const [{ id }] = await sql`
    insert into auth_app.users (username, password_hash, role) values (${`nguoi-${role}`}, 'x', ${role}) returning id`;
  for (const item of grants) await sql`insert into auth_app.grants (user_id, item_id) values (${id}, ${item})`;
  const cookie = `${SESSION_COOKIE}=${await createSession(db, id as string)}`;
  return (changes: unknown[]) =>
    app.request('/api/changes', {
      method: 'POST',
      headers: { cookie, origin: TEST_ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ changes }),
    });
}
const create = (id: string, parentId: string, name = 'Mới', rank = 5000) => ({ op: 'create', id, parentId, name, rank });
const row = async (id: string) =>
  (await sql`select type, parent_id, name, no, sort_order, status from items where id = ${id}`)[0];
const createdOf = async (response: Response) => ((await response.json()) as { created: Created[] }).created;

describe('create trong /api/changes', () => {
  it('tạo cha rồi con trong một gói, trả uid, no, rank; patch sau đó áp được', async () => {
    const send = await as('superadmin');
    const response = await send([
      create('n1', EPIC, 'Task mới', 5000),
      create('n2', 'n1', 'Subtask mới', 5001),
      { op: 'patch', id: 'n2', fields: { name: 'Đã đổi' } },
    ]);
    expect(response.status).toBe(200);
    const made = await createdOf(response);
    expect(made.map((m) => [m.id, m.rank])).toEqual([['n1', 5000], ['n2', 5001]]);
    expect(made[0].uid).toBeGreaterThan(0);
    expect(made[1].no).toBe(1);
    expect(await row('n1')).toMatchObject({ type: 'task', parent_id: EPIC, no: made[0].no, status: 'todo' });
    expect(await row('n2')).toMatchObject({ type: 'subtask', parent_id: 'n1', name: 'Đã đổi', sort_order: 5001 });
  });

  it('gửi lại create đã lưu thì không lỗi, không tạo trùng, tên theo bản sau', async () => {
    const send = await as('superadmin');
    const [first] = await createdOf(await send([create('n1', EPIC, 'Cũ')]));
    const response = await send([create('n1', EPIC, 'Mới hơn', 5002)]);
    expect(response.status).toBe(200);
    expect(await createdOf(response)).toEqual([{ ...first, rank: 5002 }]);
    expect(await row('n1')).toMatchObject({ name: 'Mới hơn', no: first.no });
    expect((await sql`select count(*)::int as n from items where id = 'n1'`)[0].n).toBe(1);
  });

  it.each([
    ['người chỉ xem', 'viewer', ['s1'], TASK],
    ['ngoài phạm vi', 'user', ['s1'], FAR_TASK],
  ])('%s: 409, không ghi gì của cả gói', async (_, role, grants, parent) => {
    const send = await as(role, grants);
    const response = await send([{ op: 'patch', id: TASK, fields: { name: 'Không được ghi' } }, create('n1', parent)]);
    expect(response.status).toBe(409);
    expect(await row('n1')).toBeUndefined();
    expect((await row(TASK)).name).not.toBe('Không được ghi');
  });

  it.each([
    ['Space (cần key)', 's1'],
    ['Subtask (không có cấp dưới)', SUB],
    ['cha không tồn tại', 'khong-co'],
  ])('dưới %s: 409', async (_, parent) => {
    const send = await as('superadmin');
    expect((await send([create('n1', parent)])).status).toBe(409);
    expect(await row('n1')).toBeUndefined();
  });

  it('mã đã tồn tại dưới cha khác: 409', async () => {
    const send = await as('superadmin');
    const response = await send([create(TASK, TASK)]);
    expect(response.status).toBe(409);
    expect((await row(TASK)).type).toBe('task');
  });
});
