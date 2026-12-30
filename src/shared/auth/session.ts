/** Phiên đăng nhập phía web. Không lưu xuống trình duyệt: cookie do API quản lý. */
import { create } from 'zustand';
import { isModuleId, type ModuleId } from '../domain/modules';

export interface SessionUser {
  id: string;
  username: string;
  role: string;
  /** Chức năng được dùng; chỉ để ẩn giao diện, API tự chặn. */
  modules: ModuleId[];
}

/** Mã xác nhận API đòi khi đăng nhập. */
export interface Captcha {
  id: string;
  image: string;
}

export interface LoginFailure {
  message: string;
  captcha?: Captcha;
}

const TIMEOUT_MS = 15000;
const LOGIN_FAILED = 'Không đăng nhập được. Kiểm tra kết nối rồi thử lại.';
const CHANGE_FAILED = 'Không đổi được mật khẩu. Kiểm tra kết nối rồi thử lại.';
const WRONG_ADDRESS =
  'Địa chỉ đang mở không được phép đăng nhập. Mở đúng địa chỉ đã cấu hình (APP_ORIGIN, mặc định http://localhost:5173).';

/** API trả 401: phiên đã hết, bị thu hồi hoặc chưa đăng nhập. */
export class Unauthorized extends Error {
  constructor() {
    super('Phiên đăng nhập đã hết.');
    this.name = 'Unauthorized';
  }
}

/** `fetch` tới API của ứng dụng; gặp 401 thì đánh dấu hết phiên hoặc buộc đăng nhập lại. */
export async function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, init);
  if (response.status === 401) {
    if (await isRevoked(response)) useSession.getState().revoke();
    else useSession.getState().expire();
    throw new Unauthorized();
  }
  return response;
}

/** Phiên bị thu hồi (đổi mật khẩu, khóa tài khoản) thì API nói rõ lý do; hết phiên thường thì thân rỗng. */
async function isRevoked(response: Response): Promise<boolean> {
  try {
    return ((await response.json()) as { reason?: unknown }).reason === 'relogin';
  } catch {
    return false;
  }
}

const send = (url: string, body: unknown) =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

const askMe = () => fetch('/api/auth/me', { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });

/** Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
async function readUser(response: Response): Promise<SessionUser | null> {
  const { user } = ((await response.json()) ?? {}) as { user?: Partial<SessionUser> | null };
  const { id, username, role, modules } = user ?? {};
  return typeof id === 'string' && typeof username === 'string' && typeof role === 'string' && Array.isArray(modules)
    ? { id, username, role, modules: modules.filter(isModuleId) }
    : null;
}

/** Chỉ nhận ảnh nhúng sẵn, không để API bảo trình duyệt tải ảnh ở nơi khác. */
function readCaptcha(value: unknown): Captcha | undefined {
  const { id, image } = (value ?? {}) as Partial<Captcha>;
  return typeof id === 'string' && typeof image === 'string' && image.startsWith('data:image/svg+xml;base64,')
    ? { id, image }
    : undefined;
}

async function readError(response: Response, fallback: string): Promise<string> {
  const { error } = (await response.json()) as { error?: unknown };
  return typeof error === 'string' ? error : fallback;
}

interface SessionState {
  /** `unknown`: chưa hỏi API; `unreachable`: hỏi không được. */
  status: 'unknown' | 'in' | 'out' | 'unreachable';
  user: SessionUser | null;
  /** Phiên đã bị thu hồi: giao diện buộc đăng nhập lại. */
  relogin: boolean;
  /** Trang này đang tự đổi mật khẩu: phiên bị thu hồi là do chính nó, không cần báo. */
  passwordChanging: boolean;
  check: () => Promise<void>;
  /** Hỏi lại API xem phiên còn dùng được không (khi đổi route, tab hiện lại). */
  verify: () => Promise<void>;
  /** `null` khi thành công. */
  login: (username: string, password: string, captcha?: { id: string; answer: string }) => Promise<LoginFailure | null>;
  newCaptcha: () => Promise<Captcha | null>;
  /** `null` khi đúng, không thì câu báo lỗi. */
  checkPassword: (password: string) => Promise<string | null>;
  changePassword: (current: string, password: string) => Promise<string | null>;
  /** `false` khi không gọi được API: phiên vẫn còn. */
  logout: () => Promise<boolean>;
  /** API báo phiên đã hết. */
  expire: () => void;
  /** API báo phiên đã bị thu hồi. */
  revoke: () => void;
}

export const useSession = create<SessionState>()((set, get) => {
  const signedOut = () => set({ status: 'out', user: null });

  /** Gọi một lệnh về mật khẩu; `null` khi API nhận. */
  const passwordCall = async (url: string, body: unknown): Promise<string | null> => {
    try {
      const response = await send(url, body);
      if (response.status === 204) return null;
      if (response.status === 400 || response.status === 429) return await readError(response, CHANGE_FAILED);
      if (response.status === 401) {
        if (await isRevoked(response)) set({ relogin: true });
        else get().expire();
      }
      return CHANGE_FAILED;
    } catch {
      // Không ghi lỗi kèm nội dung request: có mật khẩu.
      return CHANGE_FAILED;
    }
  };

  return {
    status: 'unknown',
    user: null,
    relogin: false,
    passwordChanging: false,
    check: async () => {
      if (get().status === 'unreachable') set({ status: 'unknown' });
      try {
        const response = await askMe();
        if (response.status === 401) {
          if (await isRevoked(response)) set({ relogin: true });
          return signedOut();
        }
        const user = response.ok ? await readUser(response) : null;
        set(user ? { status: 'in', user } : { status: 'unreachable', user: null });
      } catch (error) {
        console.warn('Không kiểm tra được phiên.', error);
        set({ status: 'unreachable', user: null });
      }
    },
    verify: async () => {
      if (get().status !== 'in' || get().relogin) return;
      try {
        const response = await askMe();
        if (response.status !== 401) return;
        if (await isRevoked(response)) get().revoke();
        else get().expire();
      } catch (error) {
        // Mất mạng không phải là mất phiên.
        console.warn('Không kiểm tra được phiên.', error);
      }
    },
    login: async (username, password, captcha) => {
      try {
        const response = await send('/api/auth/login', {
          username,
          password,
          ...(captcha ? { captchaId: captcha.id, captcha: captcha.answer } : {}),
        });
        // API chỉ nhận request ghi từ đúng một địa chỉ web.
        if (response.status === 403) return { message: WRONG_ADDRESS };
        if (response.status === 401 || response.status === 429) {
          const body = (await response.json()) as { error?: unknown; captcha?: unknown };
          const message = typeof body.error === 'string' ? body.error : LOGIN_FAILED;
          const next = readCaptcha(body.captcha);
          return next ? { message, captcha: next } : { message };
        }
        const user = response.ok ? await readUser(response) : null;
        if (!user) return { message: LOGIN_FAILED };
        set({ status: 'in', user, relogin: false, passwordChanging: false });
        return null;
      } catch {
        return { message: LOGIN_FAILED };
      }
    },
    newCaptcha: async () => {
      try {
        const response = await fetch('/api/auth/captcha', { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!response.ok) return null;
        return readCaptcha(((await response.json()) as { captcha?: unknown }).captcha) ?? null;
      } catch (error) {
        console.warn('Không lấy được mã xác nhận.', error);
        return null;
      }
    },
    checkPassword: (password) => passwordCall('/api/auth/password/check', { password }),
    changePassword: async (current, password) => {
      // Đặt cờ trước khi gửi: request khác có thể thấy phiên bị thu hồi trước khi phản hồi này về.
      set({ passwordChanging: true });
      const error = await passwordCall('/api/auth/password', { current, password });
      if (error) set({ passwordChanging: false });
      return error;
    },
    logout: async () => {
      try {
        const response = await send('/api/auth/logout', {});
        if (!response.ok && response.status !== 401) return false;
        signedOut();
        return true;
      } catch (error) {
        console.warn('Không đăng xuất được.', error);
        return false;
      }
    },
    expire: () => {
      if (get().status === 'in') signedOut();
    },
    revoke: () => {
      if (get().status === 'in' && !get().passwordChanging) set({ relogin: true });
    },
  };
});

/** Người đang đăng nhập có được dùng chức năng này không. */
export const useCanUse = (id: ModuleId): boolean => useSession((s) => s.user?.modules.includes(id) ?? false);

/** 403 kèm lời của server, ví dụ chức năng đã bị tắt: gửi lại cũng bị từ chối cho tới khi được cấp quyền. */
export class Forbidden extends Error {}

export async function rejectForbidden(response: Response): Promise<void> {
  if (response.status !== 403) return;
  const { error } = (await response.json().catch(() => ({}))) as { error?: unknown };
  if (typeof error === 'string') throw new Forbidden(error);
}
