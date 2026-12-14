// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import type { Database } from '../db/client';
import { TEST_ORIGIN } from '../test/session';
import { parseChangeSet, parseNewItem } from './schema';

const patch = (fields: Record<string, unknown>, id = 's1') => ({ op: 'patch', id, fields });
const one = (change: unknown) => ({ changes: [change] });
const many = (n: number) => ({ changes: Array.from({ length: n }, () => patch({ name: 'a' })) });

describe('parseChangeSet', () => {
  it('nhận patch và move đúng dạng', () => {
    const changes = [
      patch({ name: 'a', description: 'x'.repeat(256), status: 'pending', urgent: false }),
      patch({ start: '2026-09-01', end: '2026-09-02' }),
      patch({ progress: 0 }),
      patch({ progress: 100 }),
      patch({ rank: 0 }),
      patch({ rank: 2147483647 }),
      { op: 'move', id: 's1-p1-e1', parentId: 's1-p2' },
    ];
    expect(parseChangeSet({ changes })).toEqual(changes);
  });

  it.each([1, 500])('nhận gói %i thay đổi', (n) => {
    expect(parseChangeSet(many(n))).toHaveLength(n);
  });

  it.each(['', 'An', 'a'.repeat(100)])('nhận assignee "%s"', (assignee) => {
    expect(parseChangeSet(one(patch({ assignee })))).not.toBeNull();
  });

  it.each([
    ['assignee quá 100 ký tự', one(patch({ assignee: 'a'.repeat(101) }))],
    ['assignee dạng số', one(patch({ assignee: 5 }))],
    ['assignee có ký tự NUL', one(patch({ assignee: 'a\u0000b' }))],
    ['gói rỗng', many(0)],
    ['gói 501', many(501)],
    ['rank âm', one(patch({ rank: -1 }))],
    ['rank lẻ', one(patch({ rank: 1.5 }))],
    ['rank quá lớn', one(patch({ rank: 2147483648 }))],
    ['trường uid', one(patch({ uid: 5 }))],
    ['trường code', one(patch({ code: 'ABC' }))],
    ['trường no', one(patch({ no: 5 }))],
    ['trường lastChildNo', one(patch({ lastChildNo: 5 }))],
    ['trường parentId trong patch', one(patch({ parentId: 's2' }))],
    ['patch không có trường nào', one(patch({}))],
    ['trạng thái lạ', one(patch({ status: 'xong' }))],
    ['urgent không phải boolean', one(patch({ urgent: 'true' }))],
    ['progress âm', one(patch({ progress: -1 }))],
    ['progress quá 100', one(patch({ progress: 101 }))],
    ['progress lẻ', one(patch({ progress: 1.5 }))],
    ['progress dạng chữ', one(patch({ progress: '1' }))],
    ['ngày không tồn tại', one(patch({ start: '2026-02-30' }))],
    ['ngày sai dạng', one(patch({ end: '2026-9-1' }))],
    ['tên rỗng', one(patch({ name: '' }))],
    ['tên chỉ gồm khoảng trắng', one(patch({ name: ' \t\n ' }))],
    ['tên quá 200 ký tự', one(patch({ name: 'a'.repeat(201) }))],
    ['mô tả quá 10000 ký tự', one(patch({ description: 'a'.repeat(10001) }))],
    ['ký tự NUL', one(patch({ name: 'a\u0000b' }))],
    ['mã mục sai dạng', one(patch({ name: 'a' }, "s1'; drop table items"))],
    ['op lạ', one({ op: 'purge', id: 's1' })],
    ['move thiếu cha', one({ op: 'move', id: 's1' })],
    ['khóa thừa', { changes: [patch({ name: 'a' })], force: true }],
    ['thân không phải object', 'x'],
    ['thân null', null],
  ])('từ chối %s', (_, body) => {
    expect(parseChangeSet(body)).toBeNull();
  });
});

describe('parseNewItem: key theo cấp', () => {
  const item = (parentId: string | null, code: string) => ({
    id: 'n-1',
    parentId,
    name: 'Thử',
    description: '',
    start: '2026-09-01',
    end: '2026-09-02',
    status: 'todo',
    urgent: false,
    code,
  });

  it.each(['A1', '2026', 'ABCDEF123456'])('nhận Project key %s', (code) => {
    expect(parseNewItem(item('s1', code))).not.toBeNull();
  });

  it.each([
    ['Project key 13 ký tự', 's1', 'ABCDEF1234567'],
    ['Project key có khoảng trắng', 's1', 'AB 1'],
    ['Space key có số', null, 'AB1'],
    ['Space key 9 ký tự', null, 'ABCDEFGHI'],
  ])('từ chối %s', (_, parentId, code) => {
    expect(parseNewItem(item(parentId, code))).toBeNull();
  });
});

describe('POST /api/changes: chặn trước khi chạm database', () => {
  // Chỉ câu tra phiên được trả lời; mọi lần ghi đều là lỗi của test.
  const db = {
    execute: async () => [{ id: 'u', username: 'thu-nghiem', role: 'superadmin' }],
    transaction: () => Promise.reject(new Error('không được gọi')),
  } as unknown as Database;
  const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => 'local' });
  const signed = { origin: TEST_ORIGIN, cookie: `__Host-mypm_session=${'a'.repeat(43)}` };
  const post = (body: string, headers: Record<string, string> = { 'content-type': 'application/json' }) =>
    app.request('/api/changes', { method: 'POST', body, headers: { ...signed, ...headers } });
  const valid = JSON.stringify(many(1));

  it.each([JSON.stringify(many(501)), 'không phải JSON'])('thân sai thì 400', async (body) => {
    expect((await post(body)).status).toBe(400);
  });

  it.each([{}, { 'content-type': 'text/plain' }])('không phải JSON theo header %j thì 415', async (headers) => {
    expect((await post(valid, headers as Record<string, string>)).status).toBe(415);
  });

  it.each(['cross-site', 'same-site'])('trang khác gọi sang (%s) thì 403', async (site) => {
    expect((await post(valid, { 'content-type': 'application/json', 'sec-fetch-site': site })).status).toBe(403);
  });

  it('thân quá lớn thì 413', async () => {
    expect((await post('x'.repeat(2_000_001))).status).toBe(413);
  });
});

describe('parseChangeSet: create', () => {
  const create = { op: 'create', id: 'n-1', parentId: 's1-p1-e1', name: 'Task mới', rank: 3 };

  it('nhận đúng dạng', () => {
    expect(parseChangeSet(one(create))).toEqual([create]);
  });

  it.each([
    ['tên trống', { name: ' ' }],
    ['tên quá 200 ký tự', { name: 'a'.repeat(201) }],
    ['không có cha', { parentId: null }],
    ['rank âm', { rank: -1 }],
    ['trường lạ', { code: 'ABC' }],
  ])('từ chối %s', (_, over) => {
    expect(parseChangeSet(one({ ...create, ...over }))).toBeNull();
  });
});
