/** Gọi API của màn Cài đặt. Giao diện không tự gọi `fetch`. */
import { apiFetch } from '../../../shared/auth/session';

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const TIMEOUT_MS = 15000;
export const FAILED = 'Không thực hiện được. Kiểm tra kết nối rồi thử lại.';

/** `read` kiểm tra phản hồi (dữ liệu không tin cậy) và trả `undefined` khi sai dạng. */
export async function call<T>(method: string, url: string, read: (body: unknown) => T | undefined, body?: unknown): Promise<Result<T>> {
  try {
    const response = await apiFetch(url, {
      method,
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const answer: unknown = response.status === 204 ? null : await response.json();
    if (response.ok) {
      const data = read(answer);
      return data === undefined ? { ok: false, error: FAILED } : { ok: true, data };
    }
    const { error } = (answer ?? {}) as { error?: unknown };
    return { ok: false, error: typeof error === 'string' ? error : FAILED };
  } catch {
    // Không ghi lỗi kèm nội dung request: có thể có mật khẩu.
    return { ok: false, error: FAILED };
  }
}
