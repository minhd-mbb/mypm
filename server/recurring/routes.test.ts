// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import type { Database } from '../db/client';
import { TEST_ORIGIN } from '../test/session';

// Chỉ câu tra phiên được trả lời; mọi truy vấn khác là lỗi của test (đầu vào sai phải bị chặn trước đó).
const fail = () => {
  throw new Error('không được gọi');
};
const db = {
  execute: async () => [{ id: 'u', username: 'thu-nghiem', role: 'superadmin' }],
  transaction: () => Promise.reject(new Error('không được gọi')),
  select: fail,
  insert: fail,
  update: fail,
  delete: fail,
} as unknown as Database;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => 'local' });
const signed = { origin: TEST_ORIGIN, cookie: `__Host-mypm_session=${'a'.repeat(43)}` };
const json = { 'content-type': 'application/json' };
const call = (method: string, path: string, body?: string, headers: Record<string, string> = json) =>
  app.request(path, { method, body, headers: { ...signed, ...headers } });

const rule = { unit: 'week', every: 1, monthMode: 'date', weekday: 3, nth: 1 };
const ok = {
  id: 'n-abc123',
  name: 'Báo cáo tuần',
  abbr: 'BCT',
  status: 'todo',
  assignee: '',
  description: '',
  start: '2026-12-02',
  end: null,
  rule,
};
const post = (body: unknown) => call('POST', '/api/recurring', JSON.stringify(body));
const patch = (body: unknown, id = 'n-abc123') => call('PATCH', `/api/recurring/${id}`, JSON.stringify(body));

describe('GET /api/recurring: chặn đầu vào sai', () => {
  it.each([
    ['thiếu from, to', ''],
    ['thiếu to', '?from=2026-12-01'],
    ['ngày sai dạng', '?from=1/12/2026&to=2026-12-31'],
    ['ngày không tồn tại', '?from=2026-02-30&to=2026-03-30'],
    ['khoảng ngược', '?from=2026-12-31&to=2026-12-01'],
    ['khoảng 63 ngày', '?from=2026-01-01&to=2026-03-04'],
  ])('%s thì 400', async (_, query) => {
    expect((await call('GET', `/api/recurring${query}`)).status).toBe(400);
  });
});

describe('POST /api/recurring: chặn đầu vào sai', () => {
  it.each([
    ['tên trống', { ...ok, name: '' }],
    ['tên chỉ khoảng trắng', { ...ok, name: '   ' }],
    ['tên 201 ký tự', { ...ok, name: 'a'.repeat(201) }],
    ['tên có NUL', { ...ok, name: 'a\u0000b' }],
    ['viết tắt trống', { ...ok, abbr: '' }],
    ['viết tắt chỉ khoảng trắng', { ...ok, abbr: '   ' }],
    ['viết tắt 8 ký tự', { ...ok, abbr: 'ABCDEFGH' }],
    ['trạng thái lạ', { ...ok, status: 'xong' }],
    ['assignee 101 ký tự', { ...ok, assignee: 'a'.repeat(101) }],
    ['mô tả 10001 ký tự', { ...ok, description: 'a'.repeat(10001) }],
    ['ngày bắt đầu không tồn tại', { ...ok, start: '2026-02-30' }],
    ['ngày bắt đầu sai dạng', { ...ok, start: '2/12/2026' }],
    ['kết thúc trước bắt đầu', { ...ok, end: '2026-12-01' }],
    ['unit lạ', { ...ok, rule: { ...rule, unit: 'hour' } }],
    ['every 0', { ...ok, rule: { ...rule, every: 0 } }],
    ['every 366', { ...ok, rule: { ...rule, every: 366 } }],
    ['every lẻ', { ...ok, rule: { ...rule, every: 1.5 } }],
    ['monthMode lạ', { ...ok, rule: { ...rule, monthMode: 'x' } }],
    ['weekday 7', { ...ok, rule: { ...rule, weekday: 7 } }],
    ['nth 6', { ...ok, rule: { ...rule, nth: 6 } }],
    ['luật có trường lạ', { ...ok, rule: { ...rule, extra: 1 } }],
    ['trường lạ', { ...ok, userId: 'x' }],
    ['mã sai dạng', { ...ok, id: "x'; drop table items; --" }],
    ['thiếu luật', { ...ok, rule: undefined }],
  ])('%s thì 400', async (_, body) => {
    expect((await post(body)).status).toBe(400);
  });

  it('thân không phải JSON thì 400', async () => {
    expect((await call('POST', '/api/recurring', 'không phải JSON')).status).toBe(400);
  });

  it('không phải content-type JSON thì 415', async () => {
    expect((await call('POST', '/api/recurring', JSON.stringify(ok), { 'content-type': 'text/plain' })).status).toBe(415);
  });

  it('trang khác gọi sang thì 403', async () => {
    const response = await call('POST', '/api/recurring', JSON.stringify(ok), { ...json, 'sec-fetch-site': 'cross-site' });
    expect(response.status).toBe(403);
  });

  it('thân quá 70 KB thì 413', async () => {
    expect((await post({ ...ok, description: 'a'.repeat(71_000) })).status).toBe(413);
  });
});

describe('PATCH, DELETE, đánh dấu: chặn đầu vào sai', () => {
  it.each([
    ['không có trường nào', {}],
    ['trường lạ', { userId: 'x' }],
    ['không được đổi mã', { id: 'n-khac' }],
    ['tên trống', { name: ' ' }],
    ['viết tắt dài quá', { abbr: 'ABCDEFGH' }],
    ['luật thiếu trường', { rule: { unit: 'day' } }],
    ['kết thúc sai dạng', { end: '2026-13-01' }],
  ])('PATCH %s thì 400', async (_, body) => {
    expect((await patch(body)).status).toBe(400);
  });

  it('PATCH, DELETE, đánh dấu với mã sai dạng thì 400', async () => {
    expect((await patch({ name: 'a' }, 'Mã Sai')).status).toBe(400);
    expect((await call('DELETE', '/api/recurring/M%C3%A3', undefined, {})).status).toBe(400);
    expect((await call('PUT', '/api/recurring/Ma_Sai/marks/2026-12-02', undefined, {})).status).toBe(400);
  });

  it.each(['hom-nay', '2026-02-30', '2026-12-2', '02-12-2026'])('đánh dấu ngày %s thì 400', async (date) => {
    expect((await call('PUT', `/api/recurring/n-abc123/marks/${date}`, undefined, {})).status).toBe(400);
    expect((await call('DELETE', `/api/recurring/n-abc123/marks/${date}`, undefined, {})).status).toBe(400);
  });

  it('trang khác gọi sang thì 403', async () => {
    const cross = { 'sec-fetch-site': 'cross-site' };
    expect((await call('DELETE', '/api/recurring/n-abc123', undefined, cross)).status).toBe(403);
    expect((await call('PUT', '/api/recurring/n-abc123/marks/2026-12-02', undefined, cross)).status).toBe(403);
    expect((await call('DELETE', '/api/recurring/n-abc123/marks/2026-12-02', undefined, cross)).status).toBe(403);
  });
});

describe('chưa đăng nhập', () => {
  it.each([
    ['GET', '/api/recurring?from=2026-12-01&to=2026-12-31'],
    ['POST', '/api/recurring'],
    ['PATCH', '/api/recurring/n-abc123'],
    ['DELETE', '/api/recurring/n-abc123'],
    ['PUT', '/api/recurring/n-abc123/marks/2026-12-02'],
    ['DELETE', '/api/recurring/n-abc123/marks/2026-12-02'],
  ])('%s %s trả 401 rỗng', async (method, path) => {
    const response = await app.request(path, { method, headers: { origin: TEST_ORIGIN, ...json } });
    expect(response.status).toBe(401);
    expect(await response.text()).toBe('');
  });
});
