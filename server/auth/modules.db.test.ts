/** Phân quyền chức năng: server chặn API của chức năng đã tắt, lưu cùng quyền Space, Project. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { MODULE_IDS, type ModuleId } from '../../src/shared/domain/modules';
import { createApp } from '../app';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { TEST_ORIGIN } from '../test/session';
import { SESSION_COOKIE } from './routes';
import { createSession } from './sessions';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => '192.0.2.1' });
const OFF = 'Bạn không được dùng chức năng này.';

const clean = () => sql`truncate auth_app.users, auth_app.sessions cascade`;
beforeAll(async () => {
  await runMigrations(db);
  await seedDatabase(db, createSeed(), { reset: true });
});
beforeEach(clean);
afterAll(async () => {
  await clean();
  await connection.close();
});

async function person(role: string, blocked: ModuleId[] = [], username = `nguoi-${role}`) {
  const [{ id }] = await sql`
    insert into auth_app.users (username, password_hash, role, blocked_modules)
    values (${username}, 'x', ${role}, ${blocked}) returning id`;
  const cookie = `${SESSION_COOKIE}=${await createSession(db, id as string)}`;
  const call = (method: string, path: string, body?: unknown) =>
    app.request(`/api${path}`, {
      method,
      headers: { cookie, origin: TEST_ORIGIN, 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { id: id as string, call };
}

/** Một đường đọc tiêu biểu của từng chức năng. */
const RANGE = '/checkins/range?from=2026-12-01T00:00:00.000Z&to=2026-12-08T00:00:00.000Z';
const READS: Record<string, string> = {
  items: '/items',
  mindmaps: '/mindmaps',
  notes: '/notes/folders',
  recurring: '/recurring?from=2026-12-01&to=2026-12-07',
  today: '/today',
  checkins: '/checkins?item=khong-co',
  range: RANGE,
};
const blockedReads = async (who: Awaited<ReturnType<typeof person>>) => {
  const refused: string[] = [];
  for (const [name, path] of Object.entries(READS)) {
    const response = await who.call('GET', path);
    if (response.status === 403) {
      expect(await response.json()).toEqual({ error: OFF });
      refused.push(name);
    }
  }
  return refused;
};

describe('chặn API theo chức năng', () => {
  it.each<[ModuleId[], string[]]>([
    [[], []],
    [['mindmaps'], ['mindmaps']],
    [['notes'], ['notes']],
    [['projects'], ['recurring', 'today', 'checkins']],
    [['reports'], ['range']],
    [['projects', 'reports'], ['items', 'recurring', 'today', 'checkins', 'range']],
    [['settings'], []],
  ])('tắt %j thì chặn %j', async (blocked, refused) => {
    expect(await blockedReads(await person('user', blocked))).toEqual(refused);
  });

  it('tắt Dự án thì không ghi được mục, kể cả khi còn Báo cáo', async () => {
    const who = await person('user', ['projects']);
    for (const path of ['/items', '/items/batch', '/changes']) {
      expect((await who.call('POST', path, {})).status).toBe(403);
    }
    expect((await who.call('GET', '/items')).status).toBe(200);
  });

  it('tắt chức năng thì không tạo được gì trong đó', async () => {
    const who = await person('user', ['notes', 'mindmaps']);
    expect((await who.call('POST', '/notes', { folderId: null })).status).toBe(403);
    expect((await who.call('POST', '/mindmaps', {})).status).toBe(403);
    expect((await sql`select count(*)::int as n from notes`)[0].n).toBe(0);
  });

  it('Superadmin dùng được hết dù cột có giá trị', async () => {
    expect(await blockedReads(await person('superadmin', [...MODULE_IDS]))).toEqual([]);
  });
});

describe('lưu quyền chức năng', () => {
  const boss = () => person('superadmin', [], 'sep');
  const modulesOf = async (who: Awaited<ReturnType<typeof person>>) =>
    ((await (await who.call('GET', '/auth/me')).json()) as { user: { modules: string[] } }).user.modules;

  it('user mới được dùng đủ năm chức năng', async () => {
    const admin = await boss();
    const created = await admin.call('POST', '/users', { username: 'nguoi-moi', role: 'viewer', active: true });
    const { user } = (await created.json()) as { user: { id: string } };
    expect(await (await admin.call('GET', `/users/${user.id}/grants`)).json()).toEqual({
      itemIds: [],
      modules: [...MODULE_IDS],
    });
  });

  it('PUT lưu quyền; phiên đang mở bị áp dụng ở request kế tiếp', async () => {
    const admin = await boss();
    const other = await person('user');
    expect((await other.call('GET', '/notes/folders')).status).toBe(200);

    const saved = await admin.call('PUT', `/users/${other.id}/grants`, { itemIds: [], modules: ['projects', 'reports'] });
    expect(saved.status).toBe(204);
    expect((await other.call('GET', '/notes/folders')).status).toBe(403);
    expect(await modulesOf(other)).toEqual(['projects', 'reports']);
    expect(await (await admin.call('GET', `/users/${other.id}/grants`)).json()).toEqual({
      itemIds: [],
      modules: ['projects', 'reports'],
    });
  });

  it('tắt hết cả năm cũng lưu được', async () => {
    const admin = await boss();
    const other = await person('user');
    expect((await admin.call('PUT', `/users/${other.id}/grants`, { itemIds: [], modules: [] })).status).toBe(204);
    expect(await modulesOf(other)).toEqual([]);
  });

  it.each([
    ['thiếu modules', { itemIds: [] }],
    ['mã lạ', { itemIds: [], modules: ['users'] }],
    ['không phải mảng', { itemIds: [], modules: 'notes' }],
  ])('%s: 400, không đổi gì', async (_name, body) => {
    const admin = await boss();
    const other = await person('user', ['notes']);
    expect((await admin.call('PUT', `/users/${other.id}/grants`, body)).status).toBe(400);
    expect(await modulesOf(other)).toEqual(['projects', 'mindmaps', 'reports', 'settings']);
  });

  it('gán mục không hợp lệ thì quyền chức năng cũng giữ nguyên', async () => {
    const admin = await boss();
    const other = await person('user');
    const response = await admin.call('PUT', `/users/${other.id}/grants`, { itemIds: ['khong-co'], modules: [] });
    expect(response.status).toBe(409);
    expect(await modulesOf(other)).toEqual([...MODULE_IDS]);
  });

  it('database từ chối mã chức năng lạ', async () => {
    await expect(person('user', ['la' as ModuleId])).rejects.toThrow(/users_blocked_modules_check/);
  });
});
