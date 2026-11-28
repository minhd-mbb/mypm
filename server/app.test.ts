// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app';

const broken = () =>
  createApp({
    target: 'local',
    withDb: () => Promise.reject(new Error('connect postgresql://mypm:bi-mat@127.0.0.1:5432/mypm')),
  });

describe('API khi database hỏng', () => {
  it('health báo không ổn, không lộ chuỗi kết nối', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await broken().request('/api/health');
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, target: 'local' });
  });

  it('đọc dữ liệu trả 500 chung chung, log không có mật khẩu', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await broken().request('/api/items');
    expect(response.status).toBe(500);
    expect(await response.text()).toBe('{"error":"Lỗi máy chủ."}');
    expect(JSON.stringify(log.mock.calls)).not.toContain('bi-mat');
  });

  it.each(['/api/khong-co', '/api'])('địa chỉ lạ %s trả 404', async (path) => {
    expect((await broken().request(path)).status).toBe(404);
  });
});
