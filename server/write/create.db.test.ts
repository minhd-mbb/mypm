import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { NewItem } from '../../src/modules/projects/domain/changes';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { createApp } from '../app';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { signedIn, TEST_ORIGIN } from '../test/session';
import { readItemsJson } from '../read/items';
import { applyChanges } from './apply';
import { createItem } from './create';
import { RuleError } from './policy';

/** Người gọi toàn quyền: các test ở đây kiểm quy tắc ghi, không kiểm phân quyền. */
const ADMIN = { id: '00000000-0000-0000-0000-000000000000', role: 'superadmin' } as const;

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const seed = createSeed();
const TASK = 's1-p1-e1-t1';

const input = (patch: Partial<NewItem> = {}): NewItem => ({
  id: 'n-moi',
  parentId: TASK,
  name: 'Mục mới',
  description: 'Ghi chú',
  start: '2026-10-01',
  end: '2026-10-03',
  status: 'todo',
  urgent: false,
  ...patch,
});
const exists = async (id: string) => (await sql`select 1 from items where id = ${id}`).length > 0;
const count = async () => (await sql`select count(*)::int as n from items`)[0].n as number;
const retired = async () => (await sql`select code from retired_codes order by code`).map((r) => r.code as string);
const remove = (id: string) => applyChanges(db, ADMIN, [{ op: 'delete', id }]);

let session: Record<string, string>;

beforeAll(async () => {
  await runMigrations(db);
  session = await signedIn(db);
});
beforeEach(() => seedDatabase(db, seed, { reset: true }).then(() => {}));
afterAll(() => connection.close());

describe('tạo mục', () => {
  it('API cấp ID, số, cấp theo cha; mục đọc lại được', async () => {
    const created = await createItem(db, ADMIN, input({ urgent: true }));
    expect(created).toMatchObject({ id: 'n-moi', type: 'subtask', parentId: TASK, no: 5, uid: 319, urgent: true });
    const items = JSON.parse(await readItemsJson(db, ADMIN)) as { id: string }[];
    expect(items.find((i) => i.id === 'n-moi')).toEqual(created);
    expect(items.at(-1)!.id).toBe('n-moi');
  });

  it('số và ID của mục đã xóa không cấp lại', async () => {
    await createItem(db, ADMIN, input());
    await sql`update items set last_child_no = null where id = ${TASK}`;
    await remove('n-moi');
    const again = await createItem(db, ADMIN, input({ id: 'n-hai' }));
    expect(again.no).toBe(6);
    expect(again.uid).toBe(320);
  });

  it('Project cần key chưa dùng; key lưu đúng', async () => {
    const created = await createItem(db, ADMIN, input({ parentId: 's1', code: 'MOI' }));
    expect(created).toMatchObject({ type: 'project', code: 'MOI' });
    expect(created.no).toBeUndefined();
  });

  it.each([
    ['thiếu key', { parentId: 's1' }],
    ['key đang dùng', { parentId: 's1', code: 'CONGKH' }],
    ['không phải Project mà có key', { code: 'ABC' }],
    ['cha là Subtask', { parentId: `${TASK}-u1` }],
    ['cha không tồn tại', { parentId: 'khong-co' }],
    ['mã đã có', { id: `${TASK}-u1` }],
  ])('từ chối: %s', async (_, patch) => {
    await expect(createItem(db, ADMIN, input(patch))).rejects.toBeInstanceOf(RuleError);
    expect(await count()).toBe(318);
  });
});

describe('xóa mục', () => {
  it('xóa cả nhánh trong một lần', async () => {
    await remove('s1-p1-e1');
    expect(await exists(TASK)).toBe(false);
    expect(await exists(`${TASK}-u1`)).toBe(false);
    expect(await exists('s1-p1-e2')).toBe(true);
  });

  it('key của Space và Project bị xóa được nhớ, không tạo lại được', async () => {
    await remove('s2');
    expect(await retired()).toEqual(['CANHAN', 'NHATNGU', 'SUANHA']);
    await expect(createItem(db, ADMIN, input({ parentId: 's1', code: 'SUANHA' }))).rejects.toThrow('Key đã được dùng');
  });

  it('xóa hai lần không lỗi', async () => {
    await remove(TASK);
    await expect(remove(TASK)).resolves.toEqual({ moved: [] });
  });

  it('không xóa được Space cuối cùng', async () => {
    await remove('s2');
    await expect(remove('s1')).rejects.toBeInstanceOf(RuleError);
    expect(await exists('s1')).toBe(true);
  });

  it('gói có thay đổi sai thì không xóa gì', async () => {
    await expect(
      applyChanges(db, ADMIN, [
        { op: 'delete', id: TASK },
        { op: 'patch', id: TASK, fields: { name: 'x' } },
      ]),
    ).rejects.toBeInstanceOf(RuleError);
    expect(await exists(TASK)).toBe(true);
  });

  it('nạp lại dữ liệu mẫu xóa danh sách key đã bỏ', async () => {
    await remove('s2');
    await seedDatabase(db, seed, { reset: true });
    expect(await retired()).toEqual([]);
  });
});

describe('POST /api/items', () => {
  const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => 'local' });
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    app.request('/api/items', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...session, ...headers },
      body: JSON.stringify(body),
    });

  it('tạo được và trả mục đã tạo', async () => {
    const response = await post(input());
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ item: { id: 'n-moi', no: 5 } });
  });

  it('Project key gồm chữ và số, tới 12 ký tự, tạo được', async () => {
    const response = await post(input({ parentId: 's1', code: 'A1B2C3D4E5F6' }));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ item: { type: 'project', code: 'A1B2C3D4E5F6' } });
  });

  it('trái quy tắc trả 409 kèm lý do', async () => {
    const response = await post(input({ parentId: 's1', code: 'CONGKH' }));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'Key đã được dùng.' });
  });

  it.each([
    ['tên rỗng', input({ name: '   ' })],
    ['ngày ngược', input({ end: '2026-09-01' })],
    ['key sai dạng', input({ parentId: 's1', code: 'abc' })],
    ['trường lạ', { ...input(), uid: 1 }],
  ])('đầu vào sai (%s) trả 400', async (_, body) => {
    expect((await post(body)).status).toBe(400);
    expect(await count()).toBe(318);
  });

  it('trang khác gọi thì bị chặn', async () => {
    expect((await post(input(), { 'sec-fetch-site': 'cross-site' })).status).toBe(403);
  });
});
