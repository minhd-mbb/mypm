/** API Notes trên database thật: folder tối đa 3 cấp; chỉ chủ nhân đọc, ghi được. */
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

const clean = () => sql`truncate auth_app.users, auth_app.sessions, note_folders, notes cascade`;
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
    app.request(`/api/notes${path}`, {
      method,
      headers: { cookie, origin: TEST_ORIGIN, 'content-type': 'application/json', ...headers },
      ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
    });
  return { id: id as string, call };
}
type Caller = Awaited<ReturnType<typeof as>>;

const addFolder = (me: Caller, id: string, parentId: string | null = null, name = id) =>
  me.call('POST', '/folders', { id, parentId, name });
const folders = async (me: Caller) =>
  ((await (await me.call('GET', '/folders')).json()) as {
    folders: { id: string; parentId: string | null; name: string; noteCount: number }[];
  }).folders;
const shape = async (me: Caller) => (await folders(me)).map((f) => [f.id, f.parentId, f.name]).sort();
/** a > b > c và d ở gốc. */
async function tree(me: Caller) {
  await addFolder(me, 'a');
  await addFolder(me, 'b', 'a');
  await addFolder(me, 'c', 'b');
  await addFolder(me, 'd');
}
const errorOf = async (response: Response) => [response.status, ((await response.json()) as { error: string }).error];

describe('API folder của Notes', () => {
  it('tạo, đổi tên, chuyển, xóa cả nhánh', async () => {
    const me = await as('toi');
    expect((await addFolder(me, 'a', null, 'Công việc')).status).toBe(201);
    await addFolder(me, 'b', 'a', 'Năm');
    expect((await me.call('PATCH', '/folders/a', { name: 'Việc' })).status).toBe(204);
    expect((await me.call('PATCH', '/folders/b', { parentId: null })).status).toBe(204);
    expect(await shape(me)).toEqual([['a', null, 'Việc'], ['b', null, 'Năm']]);
    await me.call('PATCH', '/folders/b', { parentId: 'a' });
    expect((await me.call('DELETE', '/folders/a')).status).toBe(204);
    expect(await folders(me)).toEqual([]);
  });

  it('gửi lại lượt tạo thì không lỗi và không đè', async () => {
    const me = await as('toi');
    await addFolder(me, 'a', null, 'Một');
    expect((await addFolder(me, 'a', null, 'Hai')).status).toBe(200);
    expect(await shape(me)).toEqual([['a', null, 'Một']]);
  });

  it('không tạo được cấp 4', async () => {
    const me = await as('toi');
    await tree(me);
    expect(await errorOf(await addFolder(me, 'e', 'c'))).toEqual([409, 'Folder chỉ được tối đa 3 cấp.']);
  });

  it('chuyển không được quá 3 cấp, không vào chính nó hay con của nó', async () => {
    const me = await as('toi');
    await tree(me);
    expect(await errorOf(await me.call('PATCH', '/folders/a', { parentId: 'd' }))).toEqual([409, 'Folder chỉ được tối đa 3 cấp.']);
    for (const parentId of ['a', 'c']) {
      expect(await errorOf(await me.call('PATCH', '/folders/a', { parentId }))).toEqual([409, 'Không chuyển được folder vào chính nó.']);
    }
    expect((await me.call('PATCH', '/folders/b', { parentId: 'd' })).status).toBe(204);
  });

  it('folder thứ 201 bị từ chối', async () => {
    const me = await as('toi');
    await sql`insert into note_folders (id, user_id, name) select 'x' || n, ${me.id}, 'x' from generate_series(1, 200) as n`;
    expect((await addFolder(me, 'a')).status).toBe(409);
  });

  it.each(['user', 'superadmin'])('người khác (%s) không thấy, không sửa, không xóa được', async (role) => {
    const me = await as('toi');
    const other = await as('nguoi-khac', role);
    await addFolder(me, 'a', null, 'Riêng');
    expect(await folders(other)).toEqual([]);
    expect((await other.call('PATCH', '/folders/a', { name: 'x' })).status).toBe(404);
    expect((await other.call('DELETE', '/folders/a')).status).toBe(204);
    expect((await addFolder(other, 'x', 'a')).status).toBe(404);
    await addFolder(other, 'y');
    expect((await other.call('PATCH', '/folders/y', { parentId: 'a' })).status).toBe(404);
    // Trùng mã của người khác: không tạo được và không lộ nội dung.
    const taken = await addFolder(other, 'a', null, 'z');
    expect(taken.status).toBe(409);
    expect(await taken.text()).not.toContain('Riêng');
    expect(await shape(me)).toEqual([['a', null, 'Riêng']]);
  });

  it('viewer vẫn dùng được folder của mình', async () => {
    const me = await as('xem', 'viewer');
    expect((await addFolder(me, 'a')).status).toBe(201);
  });

  it.each([
    ['tên trống', { id: 'a', parentId: null, name: ' ' }],
    ['mã sai', { id: 'A B', parentId: null, name: 'x' }],
    ['mã dành riêng cho gốc', { id: 'root', parentId: null, name: 'x' }],
    ['trường lạ', { id: 'a', parentId: null, name: 'x', userId: 'y' }],
    ['không phải JSON', 'x{'],
  ])('tạo với %s: 400', async (_, body) => {
    const me = await as('toi');
    expect((await me.call('POST', '/folders', body)).status).toBe(400);
  });

  it('PATCH không có gì để đổi: 400', async () => {
    const me = await as('toi');
    await addFolder(me, 'a');
    expect((await me.call('PATCH', '/folders/a', {})).status).toBe(400);
  });

  it('chưa đăng nhập thì 401; sai nguồn thì 403', async () => {
    const me = await as('toi');
    expect((await app.request('/api/notes/folders')).status).toBe(401);
    expect((await me.call('POST', '/folders', { id: 'a', parentId: null, name: 'x' }, { origin: 'http://xau.test' })).status).toBe(403);
    expect((await me.call('DELETE', '/folders/a', undefined, { 'sec-fetch-site': 'cross-site' })).status).toBe(403);
  });

  it('database chặn note và folder trỏ sang folder của người khác', async () => {
    const me = await as('toi');
    const other = await as('nguoi-khac');
    await addFolder(me, 'a');
    const code = (run: PromiseLike<unknown>) =>
      Promise.resolve(run).then(
        () => 'không lỗi',
        (error: { code?: string }) => error.code,
      );
    expect(await code(sql`insert into notes (id, user_id, folder_id) values ('n1', ${other.id}, 'a')`)).toBe('23503');
    expect(await code(sql`insert into note_folders (id, user_id, parent_id, name) values ('b', ${other.id}, 'a', 'x')`)).toBe('23503');
  });

  it('xóa user thì folder và note xóa theo', async () => {
    const me = await as('toi');
    await addFolder(me, 'a');
    await sql`insert into notes (id, user_id, folder_id) values ('n1', ${me.id}, 'a')`;
    await sql`delete from auth_app.users where id = ${me.id}`;
    const [{ n }] = await sql`select (select count(*) from notes) + (select count(*) from note_folders) as n`;
    expect(Number(n)).toBe(0);
  });
});

const text = (value: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }] });
const empty = { type: 'doc', content: [{ type: 'paragraph' }] };
const addNote = (me: Caller, id = 'n1', folderId: string | null = null) => me.call('POST', '', { id, folderId });
const note = async (me: Caller, id = 'n1') => ((await (await me.call('GET', `/${id}`)).json()) as { note: unknown }).note;
const notesIn = async (me: Caller, folder = 'root') =>
  ((await (await me.call('GET', `?folder=${folder}`)).json()) as { notes: { id: string; title: string; updatedAt: string }[] }).notes;
const save = (me: Caller, body: object, id = 'n1') => me.call('PUT', `/${id}`, body);

describe('API note', () => {
  it('tạo, đọc, lưu, xóa', async () => {
    const me = await as('toi');
    const created = await addNote(me);
    expect(created.status).toBe(201);
    expect(await created.json()).toEqual({ note: { title: '', content: empty, folderId: null, version: 1 } });
    const saved = await save(me, { version: 1, title: 'Việc', content: text('làm') });
    expect([saved.status, await saved.json()]).toEqual([200, { version: 2 }]);
    expect(await note(me)).toEqual({ title: 'Việc', content: text('làm'), folderId: null, version: 2 });
    expect((await notesIn(me)).map((n) => [n.id, n.title])).toEqual([['n1', 'Việc']]);
    expect(Object.keys((await notesIn(me))[0]).sort()).toEqual(['id', 'title', 'updatedAt']);
    expect((await me.call('DELETE', '/n1')).status).toBe(204);
    expect(await notesIn(me)).toEqual([]);
    expect((await me.call('GET', '/n1')).status).toBe(404);
  });

  it('danh sách theo folder, mới sửa trước; số note của folder đúng', async () => {
    const me = await as('toi');
    await addFolder(me, 'a');
    await addNote(me, 'n1', 'a');
    await addNote(me, 'n2', 'a');
    await addNote(me, 'n3');
    await save(me, { version: 1, title: 'sau cùng', content: empty }, 'n1');
    expect((await notesIn(me, 'a')).map((n) => n.id)).toEqual(['n1', 'n2']);
    expect((await notesIn(me)).map((n) => n.id)).toEqual(['n3']);
    expect((await folders(me))[0].noteCount).toBe(2);
  });

  it('gửi lại lượt tạo thì không lỗi và không đè', async () => {
    const me = await as('toi');
    await addNote(me);
    await save(me, { version: 1, title: 'giữ', content: empty });
    const again = await addNote(me);
    expect(again.status).toBe(200);
    expect(await note(me)).toMatchObject({ title: 'giữ', version: 2 });
  });

  it('version cũ: 409; gửi lại đúng nội dung đã lưu thì coi như xong', async () => {
    const me = await as('toi');
    await addNote(me);
    const body = { version: 1, title: 'A', content: text('x') };
    await save(me, body);
    const retried = await save(me, body);
    expect([retried.status, await retried.json()]).toEqual([200, { version: 2 }]);
    expect((await save(me, { ...body, title: 'B' })).status).toBe(409);
    expect((await save(me, { ...body, content: text('y') })).status).toBe(409);
    expect(await note(me)).toMatchObject({ title: 'A', content: text('x'), version: 2 });
  });

  it('chuyển folder không đổi version, ngày sửa; bản đang soạn vẫn lưu được', async () => {
    const me = await as('toi');
    await addFolder(me, 'a');
    await addNote(me);
    const [before] = await notesIn(me);
    expect((await me.call('PATCH', '/n1', { folderId: 'a' })).status).toBe(204);
    expect((await notesIn(me, 'a'))[0]).toEqual(before);
    expect((await save(me, { version: 1, title: 'x', content: empty })).status).toBe(200);
    expect(await note(me)).toMatchObject({ folderId: 'a', version: 2 });
  });

  it('xóa folder thì note ở folder cháu xóa theo', async () => {
    const me = await as('toi');
    await tree(me);
    await addNote(me, 'n1', 'c');
    await me.call('DELETE', '/folders/a');
    expect((await me.call('GET', '/n1')).status).toBe(404);
  });

  it.each(['user', 'superadmin'])('người khác (%s) không thấy, không ghi, không chuyển, không xóa được', async (role) => {
    const me = await as('toi');
    const other = await as('nguoi-khac', role);
    await addFolder(me, 'a');
    await addNote(me, 'n1', 'a');
    await save(me, { version: 1, title: 'Riêng', content: text('kín') });
    expect(await notesIn(other)).toEqual([]);
    expect(await notesIn(other, 'a')).toEqual([]);
    expect((await other.call('GET', '/n1')).status).toBe(404);
    expect((await save(other, { version: 2, title: 'x', content: empty })).status).toBe(404);
    expect((await other.call('PATCH', '/n1', { folderId: null })).status).toBe(404);
    expect((await other.call('DELETE', '/n1')).status).toBe(204);
    expect((await addNote(other, 'n2', 'a')).status).toBe(404);
    await addNote(other, 'n3');
    expect((await other.call('PATCH', '/n3', { folderId: 'a' })).status).toBe(404);
    const taken = await addNote(other, 'n1');
    expect(taken.status).toBe(409);
    expect(await taken.text()).not.toContain('Riêng');
    expect(await note(me)).toMatchObject({ title: 'Riêng', folderId: 'a', version: 2 });
  });

  it.each([
    ['liên kết javascript:', { version: 1, title: 'x', content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }] }] } }],
    ['khối ảnh', { version: 1, title: 'x', content: { type: 'doc', content: [{ type: 'image' }] } }],
    ['nội dung là HTML', { version: 1, title: 'x', content: '<p>a</p>' }],
    ['tiêu đề quá dài', { version: 1, title: 'a'.repeat(201), content: empty }],
    ['thiếu version', { title: 'x', content: empty }],
    ['trường lạ', { version: 1, title: 'x', content: empty, userId: 'y' }],
    ['không phải JSON', 'x{'],
  ])('lưu với %s: 400', async (_, body) => {
    const me = await as('toi');
    await addNote(me);
    expect((await save(me, body as object)).status).toBe(400);
  });

  it('lưu và đọc lại biểu đồ; data sai thì 400; đầy trần hình vẫn dưới dung lượng cho phép', async () => {
    const me = await as('ann');
    await addNote(me);
    const shapes = Array.from({ length: 100 }, (_, i) => ({
      id: `s${i}`, kind: 'rectangle', x: i, y: i, w: 160, h: 90, stroke: 'blue', fill: 'yellow', text: 'ă'.repeat(200),
    }));
    const content = { type: 'doc', content: [{ type: 'diagram', attrs: { data: { height: 360, shapes, links: [], lines: [] } } }] };
    expect((await save(me, { version: 1, title: 'Sơ đồ', content })).status).toBe(200);
    expect(await note(me)).toMatchObject({ content });

    const broken = { type: 'doc', content: [{ type: 'diagram', attrs: { data: { height: 360 } } }] };
    expect((await save(me, { version: 2, title: 'Sơ đồ', content: broken })).status).toBe(400);
  });

  it('biểu đồ có nền khung và định dạng chữ: lưu được; giá trị sai thì 400', async () => {
    const me = await as('ann');
    await addNote(me);
    const shape = { id: 's1', kind: 'rectangle', x: 0, y: 0, w: 160, h: 90, stroke: null, fill: null, text: 'A', bold: true, ink: 'red', size: 24 };
    const diagram = (extra: object, patch: object = {}) => ({
      type: 'doc',
      content: [{ type: 'diagram', attrs: { data: { height: 360, shapes: [{ ...shape, ...patch }], links: [], lines: [], ...extra } } }],
    });
    const good = diagram({ bg: 'yellow' });
    expect((await save(me, { version: 1, title: 'Sơ đồ', content: good })).status).toBe(200);
    expect(await note(me)).toMatchObject({ content: good });
    expect((await save(me, { version: 2, title: 'Sơ đồ', content: diagram({ bg: 'pink' }) })).status).toBe(400);
    expect((await save(me, { version: 2, title: 'Sơ đồ', content: diagram({}, { size: 99 }) })).status).toBe(400);
    expect((await save(me, { version: 2, title: 'Sơ đồ', content: diagram({}, { bold: false }) })).status).toBe(400);
  });

  it('biểu đồ có textbox (texts): lưu được; ô sai thì 400', async () => {
    const me = await as('ann');
    await addNote(me);
    const box = { id: 't1', x: 10, y: 20, w: 160, text: 'Nhãn', bold: true, ink: 'blue', size: 20, bg: 'yellow' };
    const diagram = (texts: unknown) => ({
      type: 'doc',
      content: [{ type: 'diagram', attrs: { data: { height: 360, shapes: [], links: [], lines: [], texts } } }],
    });
    const good = diagram([box]);
    expect((await save(me, { version: 1, title: 'Sơ đồ', content: good })).status).toBe(200);
    expect(await note(me)).toMatchObject({ content: good });
    expect((await save(me, { version: 2, title: 'Sơ đồ', content: diagram([{ ...box, w: 5 }]) })).status).toBe(400);
    expect((await save(me, { version: 2, title: 'Sơ đồ', content: diagram([{ ...box, bg: 'pink' }]) })).status).toBe(400);
    expect((await save(me, { version: 2, title: 'Sơ đồ', content: diagram([box, box]) })).status).toBe(400);
    expect((await save(me, { version: 2, title: 'Sơ đồ', content: diagram('x') })).status).toBe(400);
  });

  it('nội dung quá 200.000 byte: 413; dưới mức thì nhận', async () => {
    const me = await as('toi');
    await addNote(me);
    expect((await save(me, { version: 1, title: '', content: text('a'.repeat(199_000)) })).status).toBe(200);
    expect((await save(me, { version: 2, title: '', content: text('a'.repeat(201_000)) })).status).toBe(413);
    expect((await me.call('PUT', '/n1', `{"x":"${'a'.repeat(250_001)}"}`)).status).toBe(413);
  });

  it('note thứ 1.001 bị từ chối', async () => {
    const me = await as('toi');
    await sql`insert into notes (id, user_id) select 'x' || n, ${me.id} from generate_series(1, 1000) as n`;
    expect((await addNote(me)).status).toBe(409);
  });

  it('mã trùng tên đường dẫn folders và tham số folder sai bị từ chối', async () => {
    const me = await as('toi');
    expect((await addNote(me, 'folders')).status).toBe(400);
    expect((await me.call('GET', '')).status).toBe(400);
    expect((await me.call('GET', '?folder=A%20B')).status).toBe(400);
  });

  it('sai nguồn thì không ghi được', async () => {
    const me = await as('toi');
    expect((await me.call('POST', '', { id: 'n1', folderId: null }, { origin: 'http://xau.test' })).status).toBe(403);
    expect((await me.call('DELETE', '/n1', undefined, { 'sec-fetch-site': 'cross-site' })).status).toBe(403);
  });
});
