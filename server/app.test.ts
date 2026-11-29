// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createApp, type AppDeps } from './app';
import { TEST_ORIGIN } from './test/session';

const broken = () => {
  const withDb = vi.fn(() => Promise.reject(new Error('connect postgresql://mypm:bi-mat@127.0.0.1:5432/mypm')));
  const app = createApp({
    target: 'local',
    withDb: withDb as AppDeps['withDb'],
    origin: TEST_ORIGIN,
    clientIp: () => 'local',
  });
  return { app, withDb };
};
/** Cookie đúng dạng; database hỏng nên không biết phiên có thật không. */
const cookie = `__Host-mypm_session=${'a'.repeat(43)}`;

describe('chưa đăng nhập', () => {
  it.each(['/api/health', '/api/items', '/api/khong-co', '/api', '/api/auth/me'])(
    'GET %s trả 401 rỗng, không chạm database',
    async (path) => {
      const { app, withDb } = broken();
      const response = await app.request(path);
      expect(response.status).toBe(401);
      expect(await response.text()).toBe('');
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(withDb).not.toHaveBeenCalled();
    },
  );

  it.each(['/api/changes', '/api/items', '/api/auth/logout'])('POST %s trả 401', async (path) => {
    const { app, withDb } = broken();
    const response = await app.request(path, {
      method: 'POST',
      headers: { origin: TEST_ORIGIN, 'content-type': 'application/json' },
      body: '{}',
    });
    expect(response.status).toBe(401);
    expect(withDb).not.toHaveBeenCalled();
  });

  it('cookie sai dạng không được tra trong database', async () => {
    const { app, withDb } = broken();
    const response = await app.request('/api/items', { headers: { cookie: '__Host-mypm_session=abc' } });
    expect(response.status).toBe(401);
    expect(withDb).not.toHaveBeenCalled();
  });
});

describe('Origin', () => {
  it.each([undefined, 'https://khac.example.test', 'http://127.0.0.1:5173', 'null'])(
    'POST với Origin %j bị từ chối',
    async (origin) => {
      const { app, withDb } = broken();
      for (const path of ['/api/changes', '/api/auth/login']) {
        const response = await app.request(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json', cookie, ...(origin ? { origin } : {}) },
          body: '{}',
        });
        expect(response.status).toBe(403);
      }
      expect(withDb).not.toHaveBeenCalled();
    },
  );
});

describe('đầu vào đăng nhập sai', () => {
  const login = (body: string) =>
    broken().app.request('/api/auth/login', {
      method: 'POST',
      headers: { origin: TEST_ORIGIN, 'content-type': 'application/json' },
      body,
    });

  it.each([
    '{}',
    'không phải JSON',
    '{"username":"a"}',
    '{"username":"","password":""}',
    '{"username":"a","password":"b","role":"x"}',
    JSON.stringify({ username: 'a', password: 'b'.repeat(201) }),
  ])('thân %s trả 400', async (body) => {
    expect((await login(body)).status).toBe(400);
  });

  it('thân quá lớn trả 413', async () => {
    expect((await login('x'.repeat(5000))).status).toBe(413);
  });
});

describe('API khi database hỏng', () => {
  it.each(['/api/health', '/api/items'])('%s trả 500 chung chung, log không có mật khẩu', async (path) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await broken().app.request(path, { headers: { cookie } });
    expect(response.status).toBe(500);
    expect(await response.text()).toBe('{"error":"Lỗi máy chủ."}');
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain('bi-mat');
  });
});
