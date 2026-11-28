// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseChanges } from './changes';
import worker from './worker';

const change = (id: unknown = 1, name: unknown = 'Tên') => ({ id, name });
const many = (n: number) => ({ changes: Array.from({ length: n }, (_, i) => change(i + 1)) });

describe('parseChanges', () => {
  it.each([1, 500])('nhận gói %i thay đổi', (n) => {
    expect(parseChanges(many(n))).toHaveLength(n);
  });

  it('chỉ giữ trường được phép', () => {
    expect(parseChanges({ changes: [{ ...change(), status: 'x' }] })).toEqual([change()]);
  });

  it.each([
    ['gói rỗng', many(0)],
    ['gói 501', many(501)],
    ['id bằng 0', { changes: [change(0)] }],
    ['id lẻ', { changes: [change(1.5)] }],
    ['id là chuỗi', { changes: [change('1')] }],
    ['thiếu name', { changes: [{ id: 1 }] }],
    ['name quá dài', { changes: [change(1, 'a'.repeat(201))] }],
    ['phần tử không phải object', { changes: [null] }],
    ['changes không phải mảng', { changes: 'x' }],
    ['thân không phải object', 'x'],
    ['thân null', null],
  ])('từ chối %s', (_, body) => {
    expect(parseChanges(body)).toBeNull();
  });
});

describe('Worker thử: chặn trước khi nối DB', () => {
  // Chuỗi kết nối không dùng được: nếu Worker lỡ nối DB thì kết quả sẽ là 500.
  const env = { HYPERDRIVE: { connectionString: 'khong-hop-le' }, PROBE_TOKEN: 'dung' };
  const context = { waitUntil: () => {}, passThroughOnException: () => {}, props: {} };
  const call = (path: string, init: RequestInit = {}, bindings = env) => worker.request(path, init, bindings, context);
  const post = (body: string, token = 'dung') =>
    call('/write', { method: 'POST', body, headers: { 'x-probe-token': token, 'content-type': 'application/json' } });

  it.each(['/read', '/write'])('%s thiếu token thì 401', async (path) => {
    expect((await call(path, { method: path === '/write' ? 'POST' : 'GET' })).status).toBe(401);
  });

  it('sai token thì 401', async () => {
    expect((await post(JSON.stringify(many(1)), 'sai')).status).toBe(401);
  });

  it('chưa cấu hình token thì mọi lượt đều 401', async () => {
    const response = await call('/read', { headers: { 'x-probe-token': '' } }, { ...env, PROBE_TOKEN: '' });
    expect(response.status).toBe(401);
  });

  it.each([JSON.stringify(many(501)), 'không phải JSON'])('thân sai thì 400', async (body) => {
    expect((await post(body)).status).toBe(400);
  });
});
