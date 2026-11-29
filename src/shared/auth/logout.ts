/** Việc mỗi module cần làm trước khi đăng xuất. Module tự đăng ký; khung ứng dụng gọi. */
export interface LogoutGuard {
  /** Gửi hết thay đổi đang chờ. `false`: chưa gửi được. */
  flush: () => Promise<boolean>;
  /** Có nội dung đang nhập mà chưa lưu. */
  hasUnsaved: () => boolean;
  /** Bỏ nội dung chưa lưu. */
  discard: () => void;
}

const guards = new Set<LogoutGuard>();

export function registerLogoutGuard(guard: LogoutGuard): () => void {
  guards.add(guard);
  return () => guards.delete(guard);
}

/** Gộp mọi đăng ký. */
export const logoutGuard: LogoutGuard = {
  flush: async () => (await Promise.all([...guards].map((g) => g.flush()))).every(Boolean),
  hasUnsaved: () => [...guards].some((g) => g.hasUnsaved()),
  discard: () => guards.forEach((g) => g.discard()),
};
