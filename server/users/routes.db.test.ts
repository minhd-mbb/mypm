/** API quản lý user: chỉ Superadmin; các nguyên tắc cấp level, khóa, xóa, phân quyền, đặt mật khẩu. */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { MODULE_IDS } from '../../src/shared/domain/modules';
import { createApp } from '../app';
import { SESSION_COOKIE } from '../auth/routes';
import { createSession } from '../auth/sessions';
import { verifyCredentials } from '../auth/users';
import { createDb, type Connection } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { TEST_ORIGIN } from '../test/session';

const url = requireTestDatabaseUrl(process.env);
const first = createDb(url);
const second = createDb(url);
const { db, sql } = first;
const appOf = (connection: Connection) =>
  createApp({ target: 'local', withDb: (run) => run(connection.db), origin: TEST_ORIGIN, clientIp: () => '192.0.2.1' });
const app = appOf(first);
const PASSWORD = 'Ab3kPq9x';
const ALL = [...MODULE_IDS];
const NOBODY = '00000000-0000-0000-0000-000000000000';

const clean = () => sql`truncate auth_app.users, auth_app.sessions cascade`;
beforeAll(async () => {
  await runMigrations(db);
  await seedDatabase(db, createSeed(), { reset: true });
});
beforeEach(clean);
afterAll(async () => {
  await clean();
  await first.close();
  await second.close();
});

async function person(role: string, username = `nguoi-${role}`, target = app) {
  const [{ id }] = await sql`
    insert into auth_app.users (username, password_hash, role) values (${username}, 'x', ${role}) returning id`;
  const cookie = `${SESSION_COOKIE}=${await createSession(db, id as string)}`;
  const call = (method: string, path: string, body?: unknown) =>
    target.request(`/api/users${path}`, {
      method,
      headers: { cookie, origin: TEST_ORIGIN, 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const me = () => app.request('/api/auth/me', { headers: { cookie } });
  return { id: id as string, call, me };
}
const boss = () => person('superadmin', 'sep');
const rowOf = async (id: string) => (await sql`select username, role, is_active from auth_app.users where id = ${id}`)[0];
const refused = async (response: Response, message: string) => {
  expect(await response.json()).toEqual({ error: message });
  expect(response.status).toBe(409);
};

describe('ai được gọi', () => {
  it.each(['admin', 'user', 'viewer'])('%s nhận 404 ở mọi đường', async (role) => {
    const other = await person(role);
    for (const [method, path] of [
      ['GET', ''],
      ['POST', ''],
      ['PATCH', `/${other.id}`],
      ['DELETE', `/${other.id}`],
      ['GET', '/containers'],
      ['GET', `/${other.id}/grants`],
      ['PUT', `/${other.id}/grants`],
      ['POST', `/${other.id}/password`],
    ]) {
      expect((await other.call(method, path, method === 'GET' ? undefined : {})).status).toBe(404);
    }
  });
});

describe('thông tin', () => {
  it('tạo user mặc định chưa có quyền gì, mật khẩu chưa dùng được; không trả hash', async () => {
    const admin = await boss();
    const response = await admin.call('POST', '', { username: '  Nguoi-Moi ', role: 'viewer', active: true });
    expect(response.status).toBe(201);
    const { user } = (await response.json()) as { user: Record<string, unknown> };
    expect(user).toEqual({ id: expect.any(String), username: 'nguoi-moi', role: 'viewer', active: true });
    expect(await verifyCredentials(db, 'nguoi-moi', '')).toBeNull();
    const list = (await (await admin.call('GET', '')).json()) as { users: object[] };
    expect(list.users).toHaveLength(2);
    expect(JSON.stringify(list)).not.toMatch(/\$2a\$|password/);
  });

  it.each([
    [{ username: 'ab', role: 'viewer', active: true }, 400],
    [{ username: 'ten-hop-le', role: 'root', active: true }, 400],
    [{ username: 'ten-hop-le', role: 'viewer' }, 400],
    [{ username: 'SEP', role: 'viewer', active: true }, 409],
  ])('từ chối %j', async (body, status) => {
    const admin = await boss();
    expect((await admin.call('POST', '', body)).status).toBe(status);
  });

  it('sửa tên, level; đổi level không thu hồi phiên', async () => {
    const admin = await boss();
    const other = await person('viewer');
    const response = await admin.call('PATCH', `/${other.id}`, { username: 'ten-moi', role: 'admin', active: true });
    expect(response.status).toBe(200);
    expect(await rowOf(other.id)).toMatchObject({ username: 'ten-moi', role: 'admin', is_active: true });
    expect((await other.me()).status).toBe(200);
  });

  it('khóa tài khoản thì phiên bị thu hồi, mở lại phiên cũ không sống lại', async () => {
    const admin = await boss();
    const other = await person('user');
    const body = { username: 'nguoi-user', role: 'user', active: false };
    expect((await admin.call('PATCH', `/${other.id}`, body)).status).toBe(200);
    expect(await (await other.me()).json()).toEqual({ reason: 'relogin' });
    await admin.call('PATCH', `/${other.id}`, { ...body, active: true });
    expect((await other.me()).status).toBe(401);
  });

  it('không tự đổi level, khóa hay xóa chính mình; vẫn đổi được tên', async () => {
    const admin = await boss();
    const body = { username: 'sep', role: 'superadmin', active: true };
    const SELF = 'Không tự đổi level hoặc khóa tài khoản của chính bạn.';
    await refused(await admin.call('PATCH', `/${admin.id}`, { ...body, role: 'admin' }), SELF);
    await refused(await admin.call('PATCH', `/${admin.id}`, { ...body, active: false }), SELF);
    await refused(await admin.call('DELETE', `/${admin.id}`), 'Không tự xóa tài khoản của chính bạn.');
    expect((await admin.call('PATCH', `/${admin.id}`, { ...body, username: 'sep-moi' })).status).toBe(200);
  });

  it('xóa user thì quyền và phiên mất theo', async () => {
    const admin = await boss();
    const other = await person('user');
    await sql`insert into auth_app.grants (user_id, item_id) values (${other.id}, 's1')`;
    expect((await admin.call('DELETE', `/${other.id}`)).status).toBe(204);
    expect(await rowOf(other.id)).toBeUndefined();
    expect((await sql`select count(*)::int as n from auth_app.grants`)[0].n).toBe(0);
    await refused(await admin.call('DELETE', `/${NOBODY}`), 'Không có user này.');
    expect((await admin.call('DELETE', '/khong-phai-uuid')).status).toBe(400);
  });

  it('hai Superadmin khóa nhau cùng lúc: vẫn còn đúng một người hoạt động', async () => {
    const one = await person('superadmin', 'mot');
    const two = await person('superadmin', 'hai', appOf(second));
    const off = (username: string) => ({ username, role: 'superadmin', active: false });
    const results = await Promise.all([one.call('PATCH', `/${two.id}`, off('hai')), two.call('PATCH', `/${one.id}`, off('mot'))]);
    expect(results.map((r) => r.status).filter((status) => status === 200).length).toBeLessThanOrEqual(1);
    const [{ n }] = await sql`select count(*)::int as n from auth_app.users where is_active and role = 'superadmin'`;
    expect(n).toBeGreaterThanOrEqual(1);
  });
});

describe('phân quyền', () => {
  it('danh sách Space, Project để chọn', async () => {
    const admin = await boss();
    const { containers } = (await (await admin.call('GET', '/containers')).json()) as {
      containers: { id: string; type: string; parentId: string | null; name: string; code: string }[];
    };
    expect(containers.map((c) => c.type).every((type) => type === 'space' || type === 'project')).toBe(true);
    expect(containers.find((c) => c.id === 's1-p1')).toMatchObject({ parentId: 's1', name: expect.any(String) });
  });

  it('ghi rồi đọc lại; ghi là thay cả danh sách', async () => {
    const admin = await boss();
    const other = await person('user');
    const read = async () => (await (await admin.call('GET', `/${other.id}/grants`)).json()) as { itemIds: string[] };
    expect((await admin.call('PUT', `/${other.id}/grants`, { itemIds: ['s1-p1', 's2', 's2'], modules: ALL })).status).toBe(204);
    expect((await read()).itemIds.sort()).toEqual(['s1-p1', 's2']);
    await admin.call('PUT', `/${other.id}/grants`, { itemIds: ['s1'], modules: ALL });
    expect((await read()).itemIds).toEqual(['s1']);
  });

  it('mã không phải Space, Project hoặc không có thật: từ chối, quyền cũ giữ nguyên', async () => {
    const admin = await boss();
    const other = await person('user');
    await admin.call('PUT', `/${other.id}/grants`, { itemIds: ['s1'], modules: ALL });
    for (const bad of ['s1-p1-e1', 'khong-co']) {
      await refused(await admin.call('PUT', `/${other.id}/grants`, { itemIds: ['s2', bad], modules: ALL }), 'Chỉ gán được Space hoặc Project đang có.');
    }
    expect((await sql`select item_id from auth_app.grants`).map((row) => row.item_id)).toEqual(['s1']);
    await refused(await admin.call('PUT', `/${NOBODY}/grants`, { itemIds: [], modules: ALL }), 'Không có user này.');
  });
});

describe('cấp lại mật khẩu', () => {
  it('đặt mật khẩu mới, thu hồi phiên; không ghi mật khẩu vào log', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const admin = await boss();
    const other = await person('user');
    expect((await admin.call('POST', `/${other.id}/password`, { password: PASSWORD })).status).toBe(204);
    expect(await verifyCredentials(db, 'nguoi-user', PASSWORD)).toMatchObject({ role: 'user' });
    expect(await (await other.me()).json()).toEqual({ reason: 'relogin' });
    const written = JSON.stringify(log.mock.calls);
    expect(written).toContain(other.id);
    expect(written).not.toContain(PASSWORD);
    log.mockRestore();
  });

  it('từ chối mật khẩu ngắn, user không có và chính mình', async () => {
    const admin = await boss();
    const other = await person('user');
    await refused(await admin.call('POST', `/${other.id}/password`, { password: '1234567' }), 'Mật khẩu cần ít nhất 8 ký tự.');
    await refused(await admin.call('POST', `/${NOBODY}/password`, { password: PASSWORD }), 'Không có user này.');
    await refused(
      await admin.call('POST', `/${admin.id}/password`, { password: PASSWORD }),
      'Dùng Đổi mật khẩu cho tài khoản của chính bạn.',
    );
  });
});

describe('thông báo khi nhập sai', () => {
  it('tên đăng nhập không hợp lệ thì nói rõ độ dài', async () => {
    const admin = await boss();
    const response = await admin.call('POST', '', { username: 'ab', role: 'viewer', active: true });
    expect(await response.json()).toEqual({ error: 'Tên đăng nhập cần từ 3 đến 64 ký tự.' });
  });
});
