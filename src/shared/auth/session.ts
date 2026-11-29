/** Phiên đăng nhập phía web. Không lưu xuống trình duyệt: cookie do API quản lý. */
import { create } from 'zustand';

export interface SessionUser {
  id: string;
  username: string;
  role: string;
}

const TIMEOUT_MS = 15000;
const LOGIN_FAILED = 'Không đăng nhập được. Kiểm tra kết nối rồi thử lại.';
const WRONG_ADDRESS =
  'Địa chỉ đang mở không được phép đăng nhập. Mở đúng địa chỉ đã cấu hình (APP_ORIGIN, mặc định http://localhost:5173).';

/** API trả 401: phiên đã hết hoặc chưa đăng nhập. */
export class Unauthorized extends Error {
  constructor() {
    super('Phiên đăng nhập đã hết.');
    this.name = 'Unauthorized';
  }
}

/** `fetch` tới API của ứng dụng; gặp 401 thì đánh dấu hết phiên. */
export async function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, init);
  if (response.status === 401) {
    useSession.getState().expire();
    throw new Unauthorized();
  }
  return response;
}

const send = (url: string, body: unknown) =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

/** Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
async function readUser(response: Response): Promise<SessionUser | null> {
  const { user } = ((await response.json()) ?? {}) as { user?: Partial<SessionUser> | null };
  const { id, username, role } = user ?? {};
  return typeof id === 'string' && typeof username === 'string' && typeof role === 'string'
    ? { id, username, role }
    : null;
}

interface SessionState {
  /** `unknown`: chưa hỏi API; `unreachable`: hỏi không được. */
  status: 'unknown' | 'in' | 'out' | 'unreachable';
  user: SessionUser | null;
  check: () => Promise<void>;
  /** `null` khi thành công, không thì câu báo lỗi. */
  login: (username: string, password: string) => Promise<string | null>;
  /** `false` khi không gọi được API: phiên vẫn còn. */
  logout: () => Promise<boolean>;
  /** API báo phiên đã hết. */
  expire: () => void;
}

export const useSession = create<SessionState>()((set, get) => {
  const signedOut = () => set({ status: 'out', user: null });

  return {
    status: 'unknown',
    user: null,
    check: async () => {
      if (get().status === 'unreachable') set({ status: 'unknown' });
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (response.status === 401) return signedOut();
        const user = response.ok ? await readUser(response) : null;
        set(user ? { status: 'in', user } : { status: 'unreachable', user: null });
      } catch (error) {
        console.warn('Không kiểm tra được phiên.', error);
        set({ status: 'unreachable', user: null });
      }
    },
    login: async (username, password) => {
      try {
        const response = await send('/api/auth/login', { username, password });
        // API chỉ nhận request ghi từ đúng một địa chỉ web.
        if (response.status === 403) return WRONG_ADDRESS;
        if (response.status === 401 || response.status === 429) {
          const { error } = (await response.json()) as { error?: unknown };
          return typeof error === 'string' ? error : LOGIN_FAILED;
        }
        const user = response.ok ? await readUser(response) : null;
        if (!user) return LOGIN_FAILED;
        set({ status: 'in', user });
        return null;
      } catch {
        // Không ghi lỗi kèm nội dung request: có mật khẩu.
        return LOGIN_FAILED;
      }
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
  };
});
