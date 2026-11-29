import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, Unauthorized, useSession } from './session';

const USER = { id: 'u1', username: 'thu-nghiem', role: 'superadmin' };
const state = () => useSession.getState();
const reply = (status: number, body?: unknown) => async () =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const offline = () => Promise.reject(new TypeError('Failed to fetch'));
const serve = (handler: (url: string, init?: RequestInit) => Promise<Response>) => {
  const fetch = vi.fn(handler);
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

beforeEach(() => useSession.setState({ status: 'unknown', user: null }));

describe('check', () => {
  it('còn phiên thì vào', async () => {
    serve(reply(200, { user: USER }));
    await state().check();
    expect(state()).toMatchObject({ status: 'in', user: USER });
  });

  it('401 thì chưa đăng nhập', async () => {
    serve(reply(401));
    await state().check();
    expect(state().status).toBe('out');
  });

  it.each([
    ['mất mạng', offline],
    ['lỗi máy chủ', reply(500, {})],
    ['phản hồi lạ', reply(200, { user: null })],
  ])('%s thì báo không liên lạc được', async (_, handler) => {
    serve(handler);
    await state().check();
    expect(state().status).toBe('unreachable');
  });
});

describe('login', () => {
  it('đúng thì vào, gửi đúng thân', async () => {
    const fetch = serve(reply(200, { user: USER }));
    await expect(state().login('thu', 'mat-khau-thu')).resolves.toBeNull();
    expect(state().status).toBe('in');
    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({ method: 'POST', body: '{"username":"thu","password":"mat-khau-thu"}' }),
    );
  });

  it.each([
    [401, 'Tên đăng nhập hoặc mật khẩu không đúng.'],
    [429, 'Thử quá nhiều lần. Đợi 15 phút rồi thử lại.'],
  ])('mã %i trả lời nhắn của API', async (status, error) => {
    useSession.setState({ status: 'out' });
    serve(reply(status, { error }));
    await expect(state().login('thu', 'sai')).resolves.toBe(error);
    expect(state().status).toBe('out');
  });

  it('mở sai địa chỉ (403) thì chỉ ra địa chỉ, không đổ cho kết nối', async () => {
    serve(reply(403, { error: 'Không được phép.' }));
    const message = await state().login('thu', 'mat-khau-thu');
    expect(message).toContain('địa chỉ');
    expect(message).toContain('APP_ORIGIN');
    expect(message).not.toContain('kết nối');
  });

  it.each([
    ['mất mạng', offline],
    ['lỗi máy chủ', reply(500, { error: 'Lỗi máy chủ.' })],
  ])('%s thì nhắn chung', async (_, handler) => {
    serve(handler);
    await expect(state().login('thu', 'sai')).resolves.toBe('Không đăng nhập được. Kiểm tra kết nối rồi thử lại.');
  });
});

describe('logout', () => {
  beforeEach(() => useSession.setState({ status: 'in', user: USER }));

  it.each([204, 401])('mã %i là đã đăng xuất', async (status) => {
    serve(reply(status));
    await expect(state().logout()).resolves.toBe(true);
  });

  it('không gọi được API thì giữ phiên', async () => {
    serve(offline);
    await expect(state().logout()).resolves.toBe(false);
    expect(state().status).toBe('in');
  });
});

describe('apiFetch', () => {
  it('401 thì đánh dấu hết phiên và ném Unauthorized', async () => {
    useSession.setState({ status: 'in', user: USER });
    serve(reply(401));
    await expect(apiFetch('/api/items')).rejects.toBeInstanceOf(Unauthorized);
    expect(state()).toMatchObject({ status: 'out', user: null });
  });

  it('mã khác trả nguyên phản hồi', async () => {
    useSession.setState({ status: 'in', user: USER });
    serve(reply(500, {}));
    expect((await apiFetch('/api/items')).status).toBe(500);
    expect(state().status).toBe('in');
  });
});
