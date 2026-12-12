import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Change } from '../../src/modules/projects/domain/changes';
import { fullKey } from '../../src/modules/projects/domain/identity';
import { rankedSeed } from '../test/seed';
import { isItems } from '../../src/modules/projects/domain/validate';
import type { Item, Items } from '../../src/modules/projects/domain/types';
import { createApp } from '../app';
import { createDb } from '../db/client';
import { requireTestDatabaseUrl } from '../db/guard';
import { runMigrations } from '../db/migrate';
import { seedDatabase } from '../db/seed';
import { signedIn, TEST_ORIGIN } from '../test/session';

const url = requireTestDatabaseUrl(process.env);
// Hai kết nối để thử hai lượt ghi chạy cùng lúc.
const first = createDb(url);
const second = createDb(url);
const appOf = (connection: typeof first) =>
  createApp({ target: 'local', withDb: (run) => run(connection.db), origin: TEST_ORIGIN, clientIp: () => 'local' });
let session: Record<string, string>;
const app = appOf(first);
const seed = rankedSeed();
const LEAF = 's1-p1-e1-t1-u1';
const TASK = 's1-p1-e1-t1';

const post = (changes: unknown[], target = app) =>
  target.request('/api/changes', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...session },
    body: JSON.stringify({ changes }),
  });
const read = async (): Promise<Items> => {
  const { items } = (await (await app.request('/api/items', { headers: session })).json()) as { items: Item[] };
  return Object.fromEntries(items.map((item) => [item.id, item]));
};
const patch = (id: string, fields: Extract<Change, { op: 'patch' }>['fields']): Change => ({ op: 'patch', id, fields });
const move = (id: string, parentId: string): Change => ({ op: 'move', id, parentId });

beforeAll(async () => {
  await runMigrations(first.db);
  session = await signedIn(first.db);
});
beforeEach(async () => {
  await seedDatabase(first.db, seed, { reset: true });
});
afterAll(async () => {
  await first.close();
  await second.close();
});

describe('Rank', () => {
  it('đổi rank thì đọc lại theo thứ tự mới', async () => {
    const before = await read();
    const [a, b] = [before[`${TASK}-u1`], before[`${TASK}-u2`]];
    expect(a.rank!).toBeLessThan(b.rank!);
    expect((await post([patch(a.id, { rank: b.rank }), patch(b.id, { rank: a.rank })])).status).toBe(200);
    const ids = Object.keys(await read());
    expect(ids.indexOf(b.id)).toBeLessThan(ids.indexOf(a.id));
  });

});

describe('ngày không bắt buộc', () => {
  it('xóa ngày bằng null; đọc lại thì trường vắng', async () => {
    expect((await post([patch(LEAF, { start: null, end: null })])).status).toBe(200);
    const item = (await read())[LEAF];
    expect(item).not.toHaveProperty('start');
    expect(item).not.toHaveProperty('end');
    await post([patch(LEAF, { end: '2026-10-05' })]);
    expect((await read())[LEAF]).toMatchObject({ end: '2026-10-05' });
    expect((await read())[LEAF]).not.toHaveProperty('start');
    expect(isItems(await read())).toBe(true);
  });

  it('tạo mục không có ngày, từng mục và cả gói', async () => {
    const send = (path: string, body: unknown) =>
      app.request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...session },
        body: JSON.stringify(body),
      });
    const single = await send('/api/items', {
      id: 'n-khong-ngay',
      parentId: TASK,
      name: 'Chưa hẹn',
      description: '',
      status: 'todo',
      urgent: false,
    });
    expect(single.status).toBe(201);
    expect(((await single.json()) as { item: Item }).item).not.toHaveProperty('start');
    const batch = await send('/api/items/batch', { parentId: TASK, items: [{ id: 'n-goi', parent: null, name: 'Trong gói' }] });
    expect(batch.status).toBe(201);
    const items = await read();
    for (const id of ['n-khong-ngay', 'n-goi']) {
      expect(items[id]).not.toHaveProperty('start');
      expect(items[id]).not.toHaveProperty('end');
    }
  });
});

describe('patch', () => {
  it('chỉ đổi trường được gửi lên', async () => {
    const response = await post([patch(LEAF, { status: 'pending', urgent: true })]);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ moved: [] });
    expect((await read())[LEAF]).toStrictEqual({ ...seed[LEAF], status: 'pending', urgent: true });
  });

  it('ghi % rồi đọc lại; về 0 thì trường vắng', async () => {
    await post([patch(LEAF, { status: 'in_progress', progress: 40 })]);
    expect((await read())[LEAF].progress).toBe(40);
    await post([patch(LEAF, { progress: 0 })]);
    expect('progress' in (await read())[LEAF]).toBe(false);
  });

  it('ghi Assignee rồi đọc lại; xóa trắng thì trường vắng', async () => {
    const who = `Nguyễn "An" '1`;
    expect((await post([patch(LEAF, { assignee: who })])).status).toBe(200);
    expect((await read())[LEAF]).toStrictEqual({ ...seed[LEAF], assignee: who });
    await post([patch(LEAF, { name: 'Tên khác' })]);
    expect((await read())[LEAF].assignee).toBe(who);
    await post([patch(LEAF, { assignee: '' })]);
    expect('assignee' in (await read())[LEAF]).toBe(false);
  });

  it('tắt Urgent thì trường vắng khi đọc lại', async () => {
    await post([patch('s1-p1-e1-t3-u2', { urgent: false })]);
    expect('urgent' in (await read())['s1-p1-e1-t3-u2']).toBe(false);
  });

  it.each([
    'Triển khai “đặc biệt” — thử ✓',
    `nháy ' và " cùng \\ gạch chéo`,
    "'); drop table items; --",
    '',
    'dòng 1\ndòng 2\t{"a":null}',
  ])('lưu và đọc lại y nguyên: %j', async (text) => {
    // Tên không được trống (SAVE-08); mô tả trống vẫn lưu được.
    const name = text.slice(0, 200) || 'Tên';
    expect((await post([patch(LEAF, { name, description: text })])).status).toBe(200);
    const item = (await read())[LEAF];
    expect([item.name, item.description]).toEqual([name, text]);
  });

  it.each(['', '   '])('tên %j: trả 400, cả gói không được ghi', async (name) => {
    const response = await post([patch(LEAF, { status: 'pending' }), patch(LEAF, { name })]);
    expect(response.status).toBe(400);
    expect((await read())[LEAF]).toStrictEqual(seed[LEAF]);
  });

  it('nhiều thay đổi cùng một mục áp theo thứ tự', async () => {
    await post([patch(LEAF, { name: 'một', status: 'done' }), patch(LEAF, { name: 'hai' })]);
    expect((await read())[LEAF]).toMatchObject({ name: 'hai', status: 'done' });
  });

  it('200 mục ghi trong một transaction', async () => {
    const transaction = vi.spyOn(first.db, 'transaction');
    const ids = Object.values(seed)
      .filter((item) => item.type === 'subtask')
      .slice(0, 200)
      .map((item) => item.id);
    const response = await post(ids.map((id) => patch(id, { status: 'cancelled' })));
    expect(response.status).toBe(200);
    expect(transaction).toHaveBeenCalledOnce();
    const after = await read();
    expect(ids.every((id) => after[id].status === 'cancelled')).toBe(true);
  });

  it.each([
    ['mục không tồn tại', patch('khong-co', { name: 'x' })],
    ['ngày kết thúc trước ngày bắt đầu', patch(LEAF, { end: '2000-01-01' })],
    ['chuyển sai cấp', move(LEAF, 's1-p1-e1')],
    ['chuyển Space', move('s1', 's2')],
    ['cha không tồn tại', move(LEAF, 'khong-co')],
  ])('%s: 409 và cả gói không được ghi', async (_, bad) => {
    const response = await post([patch(TASK, { name: 'Không được lưu' }), bad]);
    expect(response.status).toBe(409);
    expect(await read()).toStrictEqual(seed);
  });
});

describe('move', () => {
  const EPIC2 = 's1-p1-e2';

  it('cấp số kế tiếp, đưa xuống cuối, cấp dưới đổi phần đầu của key', async () => {
    const response = await post([move(TASK, EPIC2)]);
    expect(await response.json()).toEqual({ moved: [{ id: TASK, no: 6 }] });
    const items = await read();
    expect(isItems(items)).toBe(true);
    expect(fullKey(items, `${TASK}-u1`)).toBe('CONGVIEC-CONGKH-2-6-1');
    expect(items[EPIC2].lastChildNo).toBe(6);
    expect(Object.values(items).filter((i) => i.parentId === EPIC2).at(-1)!.id).toBe(TASK);
    expect(items[TASK].uid).toBe(seed[TASK].uid);
  });

  it('chuyển về không lấy lại số cũ', async () => {
    await post([move(TASK, EPIC2)]);
    const response = await post([move(TASK, 's1-p1-e1')]);
    expect(await response.json()).toEqual({ moved: [{ id: TASK, no: 6 }] });
  });

  it('Project sang Space khác giữ key riêng, không có số', async () => {
    expect(await (await post([move('s1-p1', 's2')])).json()).toEqual({ moved: [{ id: 's1-p1', no: null }] });
    expect(fullKey(await read(), 's1-p1')).toBe('CANHAN-CONGKH');
  });

  it('chuyển vào đúng cha đang có thì không đổi gì', async () => {
    expect((await post([move(TASK, 's1-p1-e1')])).status).toBe(200);
    expect(await read()).toStrictEqual(seed);
  });

  it('hai lượt chuyển cùng lúc vào một cha không trùng số', async () => {
    for (let round = 1; round <= 5; round++) {
      const responses = await Promise.all([
        post([move(`s1-p1-e3-t${round}`, EPIC2)]),
        post([move(`s1-p2-e1-t${round}`, EPIC2)], appOf(second)),
      ]);
      expect(responses.map((r) => r.status)).toEqual([200, 200]);
    }
    const items = await read();
    const numbers = Object.values(items).filter((i) => i.parentId === EPIC2).map((i) => i.no);
    expect(new Set(numbers).size).toBe(15);
    expect(items[EPIC2].lastChildNo).toBe(15);
  });
});
