import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, Unauthorized, useSession } from './session';

const USER = { id: 'u1', username: 'thu-nghiem', role: 'superadmin', modules: ['projects' as const] };
const state = () => useSession.getState();
const reply = (status: number, body?: unknown) => async () =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const offline = () => Promise.reject(new TypeError('Failed to fetch'));
const serve = (handler: (url: string, init?: RequestInit) => Promise<Response>) => {
  const fetch = vi.fn(handler);
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

beforeEach(() => useSession.setState({ status: 'unknown', user: null, relogin: false, passwordChanging: false }));

describe('check', () => {
  it('còn phiên thì vào', async () => {
    serve(reply(200, { user: USER }));
    await state().check();
    expect(state()).toMatchObject({ status: 'in', user: USER });
  });

  it('chỉ nhận mã chức năng đã biết', async () => {
    serve(reply(200, { user: { ...USER, modules: ['notes', 'la', 5] } }));
    await state().check();
    expect(state().user?.modules).toEqual(['notes']);
  });

  it('thiếu danh sách chức năng thì không coi là đã đăng nhập', async () => {
    serve(reply(200, { user: { id: 'u1', username: 'a', role: 'user' } }));
    await state().check();
    expect(state()).toMatchObject({ status: 'unreachable', user: null });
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
    [401, 'Sai username hoặc password, hãy thử lại.'],
    [429, 'Thử quá nhiều lần. Đợi 15 phút rồi thử lại.'],
  ])('mã %i trả lời nhắn của API', async (status, error) => {
    useSession.setState({ status: 'out' });
    serve(reply(status, { error }));
    await expect(state().login('thu', 'sai')).resolves.toEqual({ message: error });
    expect(state().status).toBe('out');
  });

  it('gửi kèm mã xác nhận và trả mã mới của API', async () => {
    const captcha = { id: 'c2', image: 'data:image/svg+xml;base64,AA==' };
    const fetch = serve(reply(401, { error: 'Mã xác nhận không đúng, hãy thử lại.', code: 'captcha', captcha }));
    await expect(state().login('thu', 'sai', { id: 'c1', answer: 'ACDEF' })).resolves.toEqual({
      message: 'Mã xác nhận không đúng, hãy thử lại.',
      captcha,
    });
    expect(fetch.mock.calls[0][1]!.body).toBe('{"username":"thu","password":"sai","captchaId":"c1","captcha":"ACDEF"}');
  });

  it('bỏ ảnh mã không phải dạng data của ảnh SVG', async () => {
    serve(reply(401, { error: 'x', captcha: { id: 'c', image: 'https://example.test/a.png' } }));
    await expect(state().login('thu', 'sai')).resolves.toEqual({ message: 'x' });
  });

  it('mở sai địa chỉ (403) thì chỉ ra địa chỉ, không đổ cho kết nối', async () => {
    serve(reply(403, { error: 'Không được phép.' }));
    const message = (await state().login('thu', 'mat-khau-thu'))!.message;
    expect(message).toContain('địa chỉ');
    expect(message).toContain('APP_ORIGIN');
    expect(message).not.toContain('kết nối');
  });

  it.each([
    ['mất mạng', offline],
    ['lỗi máy chủ', reply(500, { error: 'Lỗi máy chủ.' })],
  ])('%s thì nhắn chung', async (_, handler) => {
    serve(handler);
    await expect(state().login('thu', 'sai')).resolves.toEqual({
      message: 'Không đăng nhập được. Kiểm tra kết nối rồi thử lại.',
    });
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

describe('phiên bị thu hồi', () => {
  beforeEach(() => useSession.setState({ status: 'in', user: USER }));
  const revoked = reply(401, { reason: 'relogin' });

  it('apiFetch bật cờ đăng nhập lại, giữ nguyên trang', async () => {
    serve(revoked);
    await expect(apiFetch('/api/items')).rejects.toBeInstanceOf(Unauthorized);
    expect(state()).toMatchObject({ status: 'in', relogin: true });
  });

  it('mở trang bằng phiên đã thu hồi: về trang đăng nhập kèm cờ', async () => {
    useSession.setState({ status: 'unknown', user: null });
    serve(revoked);
    await state().check();
    expect(state()).toMatchObject({ status: 'out', relogin: true });
  });

  it.each([
    ['bị thu hồi', revoked, { status: 'in', relogin: true }],
    ['hết phiên thường', reply(401), { status: 'out', relogin: false }],
    ['mất mạng', offline, { status: 'in', relogin: false }],
    ['còn phiên', reply(200, { user: USER }), { status: 'in', relogin: false }],
  ])('verify khi %s', async (_, handler, expected) => {
    serve(handler);
    await state().verify();
    expect(state()).toMatchObject(expected);
  });

  it('đang tự đổi mật khẩu thì không báo đăng nhập lại', async () => {
    useSession.setState({ passwordChanging: true });
    serve(revoked);
    await expect(apiFetch('/api/items')).rejects.toBeInstanceOf(Unauthorized);
    expect(state()).toMatchObject({ status: 'in', relogin: false });
  });
});

describe('đổi mật khẩu', () => {
  beforeEach(() => useSession.setState({ status: 'in', user: USER }));

  it('kiểm mật khẩu hiện tại: đúng thì null, sai thì câu của API', async () => {
    serve(reply(204));
    await expect(state().checkPassword('cu')).resolves.toBeNull();
    serve(reply(400, { error: 'Mật khẩu hiện tại không đúng.' }));
    await expect(state().checkPassword('sai')).resolves.toBe('Mật khẩu hiện tại không đúng.');
    expect(state().status).toBe('in');
  });

  it('đổi được thì giữ cờ để không báo đăng nhập lại', async () => {
    serve(reply(204));
    await expect(state().changePassword('cu', 'moi')).resolves.toBeNull();
    expect(state().passwordChanging).toBe(true);
  });

  it.each([
    ['API từ chối', reply(400, { error: 'Mật khẩu cần ít nhất 8 ký tự.' }), 'Mật khẩu cần ít nhất 8 ký tự.'],
    ['mất mạng', offline, 'Không đổi được mật khẩu. Kiểm tra kết nối rồi thử lại.'],
  ])('%s thì bỏ cờ và báo lỗi', async (_, handler, message) => {
    serve(handler);
    await expect(state().changePassword('cu', 'moi')).resolves.toBe(message);
    expect(state().passwordChanging).toBe(false);
  });
});
