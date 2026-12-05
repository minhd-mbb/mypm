// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import type { Database } from '../db/client';
import { TEST_ORIGIN } from '../test/session';

// Chỉ câu tra phiên được trả lời; mọi truy vấn khác là lỗi của test (đầu vào sai phải bị chặn trước đó).
const db = {
  execute: async () => [{ id: 'u', username: 'thu-nghiem', role: 'superadmin' }],
  transaction: () => Promise.reject(new Error('không được gọi')),
  select: () => {
    throw new Error('không được gọi');
  },
  insert: () => {
    throw new Error('không được gọi');
  },
  delete: () => {
    throw new Error('không được gọi');
  },
} as unknown as Database;
const app = createApp({ target: 'local', withDb: (run) => run(db), origin: TEST_ORIGIN, clientIp: () => 'local' });
const signed = { origin: TEST_ORIGIN, cookie: `__Host-mypm_session=${'a'.repeat(43)}` };
const json = { 'content-type': 'application/json' };
const call = (method: string, path: string, body?: string, headers: Record<string, string> = json) =>
  app.request(path, { method, body, headers: { ...signed, ...headers } });
const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
const post = (body: unknown) => call('POST', '/api/checkins', JSON.stringify(body));
const ok = { itemId: 's1-p1-e1-t1-u1', note: 'Làm xong' };

describe('GET /api/checkins/today: chặn đầu vào sai', () => {
  it.each([
    ['thiếu since', ''],
    ['không phải giờ', '?since=hom-nay'],
    ['ngày không có giờ', '?since=2026-12-02'],
    ['quá 48 giờ trước', `?since=${encodeURIComponent(hoursFromNow(-49))}`],
    ['ở tương lai quá 1 ngày', `?since=${encodeURIComponent(hoursFromNow(25))}`],
  ])('%s thì 400', async (_, query) => {
    expect((await call('GET', `/api/checkins/today${query}`)).status).toBe(400);
  });
});

describe('GET /api/checkins: chặn đầu vào sai', () => {
  it.each(['', '?item=', "?item=a'; drop table items", '?item=A_B', `?item=${'a'.repeat(65)}`])('%s thì 400', async (query) => {
    expect((await call('GET', `/api/checkins${query}`)).status).toBe(400);
  });
});

describe('POST /api/checkins: chặn đầu vào sai', () => {
  it.each([
    ['ghi chú 501 ký tự', { ...ok, note: 'a'.repeat(501) }],
    ['ghi chú có ký tự NUL', { ...ok, note: 'a\u0000b' }],
    ['ghi chú không phải chữ', { ...ok, note: 5 }],
    ['thiếu ghi chú', { itemId: ok.itemId }],
    ['trường lạ', { ...ok, userId: 'x' }],
    ['không được gửi giờ', { ...ok, at: '2026-12-02T00:00:00Z' }],
    ['mã mục sai dạng', { ...ok, itemId: "s1'; drop table items; --" }],
    ['thiếu mã mục', { note: '' }],
  ])('%s thì 400', async (_, body) => {
    expect((await post(body)).status).toBe(400);
  });

  it('thân không phải JSON thì 400', async () => {
    expect((await call('POST', '/api/checkins', 'không phải JSON')).status).toBe(400);
  });

  it('không phải content-type JSON thì 415', async () => {
    expect((await call('POST', '/api/checkins', JSON.stringify(ok), { 'content-type': 'text/plain' })).status).toBe(415);
  });

  it('trang khác gọi sang thì 403', async () => {
    const response = await call('POST', '/api/checkins', JSON.stringify(ok), { ...json, 'sec-fetch-site': 'cross-site' });
    expect(response.status).toBe(403);
  });

  it('thân quá 4 KB thì 413', async () => {
    expect((await call('POST', '/api/checkins', JSON.stringify({ ...ok, note: 'a'.repeat(5000) }))).status).toBe(413);
  });
});

describe('DELETE /api/checkins/:id: chặn đầu vào sai', () => {
  it.each(['abc', '0', '-1', '1.5', '9007199254740993', '1e3'])('mã %s thì 400', async (id) => {
    expect((await call('DELETE', `/api/checkins/${id}`, undefined, {})).status).toBe(400);
  });

  it('trang khác gọi sang thì 403', async () => {
    const response = await call('DELETE', '/api/checkins/1', undefined, { 'sec-fetch-site': 'cross-site' });
    expect(response.status).toBe(403);
  });
});

describe('GET /api/checkins/range: chặn đầu vào sai', () => {
  const query = (from: string, to: string) => `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  it.each([
    ['thiếu cả hai', ''],
    ['thiếu to', '?from=2026-11-01T00:00:00Z'],
    ['không phải giờ', query('hom-qua', '2026-11-02T00:00:00Z')],
    ['ngày không có giờ', query('2026-11-01', '2026-11-02')],
    ['from bằng to', query('2026-11-01T00:00:00Z', '2026-11-01T00:00:00Z')],
    ['from sau to', query('2026-11-02T00:00:00Z', '2026-11-01T00:00:00Z')],
    ['quá 32 ngày', query('2026-11-01T00:00:00Z', '2026-12-03T00:00:01Z')],
  ])('%s thì 400', async (_, search) => {
    expect((await call('GET', `/api/checkins/range${search}`)).status).toBe(400);
  });
});

describe('chưa đăng nhập', () => {
  it.each([
    ['GET', '/api/checkins/today?since=2026-12-02T00:00:00Z'],
    ['GET', '/api/checkins?item=s1'],
    ['GET', '/api/checkins/range?from=2026-11-01T00:00:00Z&to=2026-11-02T00:00:00Z'],
    ['POST', '/api/checkins'],
    ['DELETE', '/api/checkins/1'],
  ])('%s %s trả 401 rỗng', async (method, path) => {
    const response = await app.request(path, { method, headers: { origin: TEST_ORIGIN, ...json } });
    expect(response.status).toBe(401);
    expect(await response.text()).toBe('');
  });
});
