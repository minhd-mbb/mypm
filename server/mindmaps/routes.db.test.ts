/** API Free mindmap trên database thật: chỉ chủ nhân đọc, ghi được bản vẽ. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { SESSION_COOKIE } from '../auth/routes';
import { createSession } from '../auth/sessions';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { TEST_ORIGIN } from '../test/session';

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => '192.0.2.1' });

const clean = () => sql`truncate auth_app.users, auth_app.sessions, mindmaps cascade`;
beforeAll(() => runMigrations(db));
beforeEach(() => clean());
afterAll(async () => {
  await clean();
  await connection.close();
});

async function as(name: string, role = 'user') {
  const [{ id }] = await sql`
    insert into auth_app.users (username, password_hash, role) values (${name}, 'x', ${role}) returning id`;
  const cookie = `${SESSION_COOKIE}=${await createSession(db, id as string)}`;
  const call = (method: string, path = '', body?: unknown, headers: Record<string, string> = {}) =>
    app.request(`/api/mindmaps${path}`, {
      method,
      headers: { cookie, origin: TEST_ORIGIN, 'content-type': 'application/json', ...headers },
      ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
    });
  return { id: id as string, call };
}
type Caller = Awaited<ReturnType<typeof as>>;
const node = { id: 'n1', parentId: null, name: 'Ý một', note: 'ghi chú', color: 'red' };
const make = (me: Caller, id = 'm1', name = 'Bản vẽ') => me.call('POST', '', { id, name });
const get = async (me: Caller, id = 'm1') => ((await (await me.call('GET', `/${id}`)).json()) as { map: unknown }).map;
const list = async (me: Caller) => ((await (await me.call('GET')).json()) as { maps: { id: string; name: string }[] }).maps;

describe('API mindmaps', () => {
  it('tạo, đọc, ghi, xóa', async () => {
    const me = await as('toi');
    expect((await make(me)).status).toBe(201);
    expect(await get(me)).toEqual({ id: 'm1', name: 'Bản vẽ', nodes: [], version: 1 });
    const saved = await me.call('PUT', '/m1', { version: 1, name: 'Đổi tên', nodes: [node] });
    expect([saved.status, await saved.json()]).toEqual([200, { version: 2 }]);
    expect(await get(me)).toEqual({ id: 'm1', name: 'Đổi tên', nodes: [node], version: 2 });
    expect((await list(me)).map((m) => [m.id, m.name])).toEqual([['m1', 'Đổi tên']]);
    expect((await me.call('DELETE', '/m1')).status).toBe(204);
    expect(await list(me)).toEqual([]);
  });

  it('gửi lại lượt tạo thì không lỗi và không đè', async () => {
    const me = await as('toi');
    await make(me);
    const again = await make(me, 'm1', 'Tên khác');
    expect(again.status).toBe(200);
    expect(await get(me)).toMatchObject({ name: 'Bản vẽ' });
  });

  it('danh sách xếp mới sửa trước', async () => {
    const me = await as('toi');
    await make(me, 'm1', 'Một');
    await make(me, 'm2', 'Hai');
    await me.call('PUT', '/m1', { version: 1, name: 'Một', nodes: [node] });
    expect((await list(me)).map((m) => m.id)).toEqual(['m1', 'm2']);
  });

  it.each(['user', 'superadmin'])('người khác (%s) không thấy, không ghi, không xóa được', async (role) => {
    const me = await as('toi');
    const other = await as('nguoi-khac', role);
    await make(me);
    expect(await list(other)).toEqual([]);
    expect((await other.call('GET', '/m1')).status).toBe(404);
    expect((await other.call('PUT', '/m1', { version: 1, name: 'x', nodes: [] })).status).toBe(404);
    expect((await other.call('DELETE', '/m1')).status).toBe(204);
    expect(await get(me)).toMatchObject({ name: 'Bản vẽ', version: 1 });
    // Trùng mã của người khác: không tạo được và không lộ nội dung.
    const taken = await make(other);
    expect(taken.status).toBe(409);
    expect(await taken.text()).not.toContain('Bản vẽ');
  });

  it('chưa đăng nhập thì 401; sai nguồn thì 403', async () => {
    const me = await as('toi');
    expect((await app.request('/api/mindmaps')).status).toBe(401);
    expect((await me.call('POST', '', { id: 'm1', name: 'x' }, { origin: 'http://xau.test' })).status).toBe(403);
  });

  it('version cũ: 409; gửi lại đúng nội dung đã lưu thì coi như xong', async () => {
    const me = await as('toi');
    await make(me);
    const body = { version: 1, name: 'A', nodes: [node] };
    await me.call('PUT', '/m1', body);
    const retried = await me.call('PUT', '/m1', body);
    expect([retried.status, await retried.json()]).toEqual([200, { version: 2 }]);
    expect((await me.call('PUT', '/m1', { ...body, name: 'B' })).status).toBe(409);
    expect(await get(me)).toMatchObject({ name: 'A', version: 2 });
  });

  it.each([
    ['nodes sai dạng', { version: 1, name: 'A', nodes: [{ ...node, color: 'black' }] }],
    ['tên trống', { version: 1, name: ' ', nodes: [] }],
    ['thiếu version', { name: 'A', nodes: [] }],
    ['trường lạ', { version: 1, name: 'A', nodes: [], userId: 'x' }],
    ['không phải JSON', 'x{'],
  ])('%s: 400', async (_, body) => {
    const me = await as('toi');
    await make(me);
    expect((await me.call('PUT', '/m1', body)).status).toBe(400);
  });

  it('thân quá 600.000 byte: 413', async () => {
    const me = await as('toi');
    await make(me);
    expect((await me.call('PUT', '/m1', `{"version":1,"name":"${'a'.repeat(600_001)}","nodes":[]}`)).status).toBe(413);
  });

  it('bản vẽ thứ 101 bị từ chối', async () => {
    const me = await as('toi');
    await sql`insert into mindmaps (id, user_id, name) select 'x' || n, ${me.id}, 'x' from generate_series(1, 100) as n`;
    expect((await make(me)).status).toBe(409);
  });

  it('xóa user thì bản vẽ xóa theo', async () => {
    const me = await as('toi');
    await make(me);
    await sql`delete from auth_app.users where id = ${me.id}`;
    expect((await sql`select count(*)::int as n from mindmaps`)[0].n).toBe(0);
  });
});
