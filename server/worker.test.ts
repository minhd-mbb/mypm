// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDb } from './db/client';
import { SECURITY_HEADERS } from './headers';
import worker, { clientIp, type Env } from './worker';

vi.mock('./db/client', () => ({ createDb: vi.fn() }));

const ORIGIN = 'https://app.example.test';
const CONNECTION = 'postgresql://u:bi-mat@hyperdrive.example.test:5432/db';
const env = (patch: Partial<Env> = {}): Env => ({
  HYPERDRIVE: { connectionString: CONNECTION },
  APP_ORIGIN: ORIGIN,
  ...patch,
});
const cookie = `__Host-mypm_session=${'a'.repeat(43)}`;
const close = vi.fn(async () => {});
/** Database giả: câu tra phiên và `select 1` trả một dòng. */
const connect = (execute: () => Promise<unknown>) =>
  vi.mocked(createDb).mockReturnValue({ db: { execute }, close } as unknown as ReturnType<typeof createDb>);

const call = async (path: string, init?: RequestInit, settings = env()) => {
  const waiting: Promise<unknown>[] = [];
  const response = await worker.fetch(new Request(`${ORIGIN}${path}`, init), settings, {
    waitUntil: (promise: Promise<unknown>) => waiting.push(promise),
  });
  await Promise.all(waiting);
  return { response, waiting };
};
const user = async () => [{ id: 'u', username: 'thu-nghiem', role: 'superadmin' }];

beforeEach(() => {
  vi.mocked(createDb).mockReset();
  close.mockClear();
});

describe('điểm vào Workers', () => {
  it('chưa đăng nhập: 401 rỗng, không mở kết nối, có header bảo mật', async () => {
    const { response } = await call('/api/health');
    expect(response.status).toBe(401);
    expect(await response.text()).toBe('');
    expect(createDb).not.toHaveBeenCalled();
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(response.headers.get(name)).toBe(value);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('đã đăng nhập: một kết nối qua Hyperdrive, gửi lần lượt, đóng sau khi trả lời', async () => {
    connect(user);
    const { response, waiting } = await call('/api/health', { headers: { cookie } });
    expect(await response.json()).toEqual({ ok: true, target: 'supabase' });
    // Kiểm phiên và xử lý dùng chung một kết nối.
    expect(createDb).toHaveBeenCalledExactlyOnceWith(CONNECTION, { max_pipeline: 1 });
    expect(waiting).toHaveLength(1);
    expect(close).toHaveBeenCalledOnce();
  });

  it('DB_TARGET=local chỉ đổi tên hiển thị', async () => {
    connect(user);
    const { response } = await call('/api/health', { headers: { cookie } }, env({ DB_TARGET: 'local' }));
    expect(await response.json()).toEqual({ ok: true, target: 'local' });
  });

  it('database lỗi: 500 chung chung, vẫn đóng kết nối, log không lộ chuỗi kết nối', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    connect(() => Promise.reject(new Error(`connect ${CONNECTION}`)));
    const { response } = await call('/api/items', { headers: { cookie } });
    expect(response.status).toBe(500);
    expect(close).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls)).not.toContain('bi-mat');
  });

  it('request ghi từ địa chỉ khác bị từ chối', async () => {
    const { response } = await call('/api/changes', {
      method: 'POST',
      headers: { cookie, origin: 'https://khac.example.test', 'content-type': 'application/json' },
      body: '{}',
    });
    expect(response.status).toBe(403);
  });

  it.each([
    ['thiếu APP_ORIGIN', { APP_ORIGIN: undefined }, 'APP_ORIGIN'],
    ['APP_ORIGIN sai dạng', { APP_ORIGIN: `${ORIGIN}/` }, 'APP_ORIGIN'],
    ['thiếu binding', { HYPERDRIVE: undefined }, 'HYPERDRIVE'],
  ])('%s: từ chối mọi request, log tên biến', async (_, patch, name) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { response } = await call('/api/items', { headers: { cookie } }, env(patch));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Máy chủ chưa được cấu hình.' });
    expect(response.headers.get('content-security-policy')).not.toBeNull();
    expect(createDb).not.toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).toContain(name);
  });

  it('địa chỉ người gọi lấy từ CF-Connecting-IP', () => {
    expect(clientIp(new Request(ORIGIN, { headers: { 'cf-connecting-ip': '192.0.2.7' } }))).toBe('192.0.2.7');
    expect(clientIp(new Request(ORIGIN, { headers: { 'x-forwarded-for': '192.0.2.8' } }))).toBe('unknown');
  });
});
