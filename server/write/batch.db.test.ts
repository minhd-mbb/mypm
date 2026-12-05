import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { NewBatch, NewItem } from '../../src/modules/projects/domain/changes';
import { createSeed } from '../../src/modules/projects/domain/seed';
import { isItems } from '../../src/modules/projects/domain/validate';
import type { Item } from '../../src/modules/projects/domain/types';
import { createApp } from '../app';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { readItemsJson } from '../read/items';
import { signedIn, TEST_ORIGIN } from '../test/session';
import { createBatch, createItem } from './create';
import { RuleError } from './policy';

/** Người gọi toàn quyền: các test ở đây kiểm quy tắc ghi, không kiểm phân quyền. */
const ADMIN = { id: '00000000-0000-0000-0000-000000000000', role: 'superadmin' } as const;

const connection = createDb(requireTestDatabaseUrl(process.env));
const { db, sql } = connection;
const seed = createSeed();
const PROJECT = 's1-p1';
const EPIC = `${PROJECT}-e1`;
const TASK = `${EPIC}-t1`;
let session: Record<string, string>;

beforeAll(async () => {
  await runMigrations(db);
  session = await signedIn(db);
});
beforeEach(() => seedDatabase(db, seed, { reset: true }).then(() => {}));
afterAll(() => connection.close());

const count = async () => (await sql`select count(*)::int as n from items`)[0].n as number;
const read = async () =>
  Object.fromEntries((JSON.parse(await readItemsJson(db, ADMIN)) as Item[]).map((item) => [item.id, item]));

const space = (patch: Partial<NewItem> = {}): NewItem => ({
  id: 'n-space',
  parentId: null,
  name: 'Không gian mới',
  description: '',
  start: '2026-10-01',
  end: '2026-10-01',
  status: 'todo',
  urgent: false,
  code: 'MOI',
  ...patch,
});
const entry = (id: string, parent: number | null, name = id) => ({
  id,
  parent,
  name,
  start: '2026-10-02',
  end: '2026-10-04',
});
const batch = (parentId = PROJECT, items = [entry('n-a', null), entry('n-b', 0), entry('n-c', 1), entry('n-d', 0), entry('n-e', null)]): NewBatch => ({
  parentId,
  items,
});

describe('tạo Space', () => {
  it('nằm cuối danh sách, có key, không có số', async () => {
    const created = await createItem(db, ADMIN, space());
    expect(created).toMatchObject({ type: 'space', parentId: null, code: 'MOI', uid: 319 });
    expect(created).not.toHaveProperty('no');
    const items = JSON.parse(await readItemsJson(db, ADMIN)) as Item[];
    expect(items.at(-1)).toEqual(created);
    expect(isItems(await read())).toBe(true);
  });

  it.each([
    ['thiếu key', space({ code: undefined })],
    ['key đang dùng', space({ code: 'CONGKH' })],
    ['mã mục đã có', space({ id: 's1' })],
  ])('từ chối %s', async (_, input) => {
    await expect(createItem(db, ADMIN, input)).rejects.toThrow(RuleError);
    expect(await count()).toBe(318);
  });

  it('key của Space đã xóa không dùng lại', async () => {
    await createItem(db, ADMIN, space());
    await sql`delete from items where id = 'n-space'`;
    await sql`insert into retired_codes (code) values ('MOI')`;
    await expect(createItem(db, ADMIN, space({ id: 'n-khac' }))).rejects.toThrow('Key đã được dùng.');
  });
});

describe('tạo nhiều mục', () => {
  it('đúng cấp, số và thứ tự; ghi số lớn nhất vào cha', async () => {
    const lastNo = seed[PROJECT].lastChildNo ?? 3;
    const created = await createBatch(db, ADMIN, batch());
    expect(created.map((i) => [i.id, i.type, i.parentId, i.no])).toEqual([
      ['n-a', 'epic', PROJECT, lastNo + 1],
      ['n-b', 'task', 'n-a', 1],
      ['n-c', 'subtask', 'n-b', 1],
      ['n-d', 'task', 'n-a', 2],
      ['n-e', 'epic', PROJECT, lastNo + 2],
    ]);
    expect(created.map((i) => i.uid)).toEqual([319, 320, 321, 322, 323]);
    expect(created[0]).toMatchObject({ status: 'todo', description: '', start: '2026-10-02', end: '2026-10-04' });
    const items = await read();
    expect(isItems(items)).toBe(true);
    for (const item of created) expect(items[item.id]).toEqual(item);
    expect([items[PROJECT].lastChildNo, items['n-a'].lastChildNo, items['n-b'].lastChildNo]).toEqual([lastNo + 2, 2, 1]);
    expect(Object.keys(items).slice(-5)).toEqual(['n-a', 'n-b', 'n-c', 'n-d', 'n-e']);
  });

  it('số của mục đã xóa không cấp lại', async () => {
    await createBatch(db, ADMIN, batch(TASK, [entry('n-a', null)]));
    const [{ no }] = await sql`select no from items where id = 'n-a'`;
    await sql`delete from items where id = 'n-a'`;
    const [again] = await createBatch(db, ADMIN, batch(TASK, [entry('n-b', null)]));
    expect(again.no).toBe((no as number) + 1);
  });

  it.each([
    ['cha là Space (sẽ tạo Project)', batch('s1')],
    ['cha không tồn tại', batch('khong-co')],
    ['sâu quá Subtask', batch(TASK, [entry('n-a', null), entry('n-b', 0)])],
    ['một mã đã tồn tại', batch(PROJECT, [entry('n-a', null), entry(TASK, 0)])],
  ])('từ chối %s, không tạo gì', async (_, input) => {
    await expect(createBatch(db, ADMIN, input)).rejects.toThrow(RuleError);
    expect(await count()).toBe(318);
  });
});

describe('API', () => {
  const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => 'local' });
  const post = (path: string, body: unknown) =>
    app.request(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...session },
      body: JSON.stringify(body),
    });

  it('tạo Space qua API', async () => {
    expect((await post('/api/items', space())).status).toBe(201);
  });

  it('tạo nhiều trả 201 kèm các mục', async () => {
    const response = await post('/api/items/batch', batch());
    expect(response.status).toBe(201);
    const { items } = (await response.json()) as { items: Item[] };
    expect(items).toHaveLength(5);
  });

  it('trái quy tắc trả 409 kèm lý do', async () => {
    const response = await post('/api/items/batch', batch('s1'));
    expect(response.status).toBe(409);
    expect(await response.json()).toHaveProperty('error');
  });

  const many = (n: number) => Array.from({ length: n }, (_, i) => entry(`n-${i}`, null));
  it.each([
    ['không có mục', batch(PROJECT, [])],
    ['quá 50 mục', batch(PROJECT, many(51))],
    ['cha trỏ tới chính nó', batch(PROJECT, [entry('n-a', 0)])],
    ['cha trỏ tới mục phía sau', batch(PROJECT, [entry('n-a', 1), entry('n-b', null)])],
    ['mã lặp trong gói', batch(PROJECT, [entry('n-a', null), entry('n-a', null)])],
    ['tên rỗng', batch(PROJECT, [entry('n-a', null, '  ')])],
    ['ngày ngược', batch(PROJECT, [{ ...entry('n-a', null), end: '2026-09-01' }])],
    ['trường lạ', { ...batch(), force: true }],
  ])('đầu vào sai (%s) trả 400', async (_, body) => {
    expect((await post('/api/items/batch', body)).status).toBe(400);
    expect(await count()).toBe(318);
  });

  it('50 mục tạo được', async () => {
    expect((await post('/api/items/batch', batch(PROJECT, many(50)))).status).toBe(201);
    expect(await count()).toBe(368);
  });
});
