/** Giữ thay đổi khi người dùng rời trang, và làm mới dữ liệu khi quay lại. */
import type { Queue } from '../sync/queue';

/** Các nguồn nội dung chưa lưu ngoài hàng đợi (chữ đang gõ trong bảng chi tiết). */
const unsaved = new Set<{ check: () => boolean; discard: () => void }>();

export function registerUnsaved(check: () => boolean, discard: () => void): () => void {
  const source = { check, discard };
  unsaved.add(source);
  return () => unsaved.delete(source);
}

export const hasUnsaved = (): boolean => [...unsaved].some((source) => source.check());
export const discardUnsaved = (): void => unsaved.forEach((source) => source.discard());

/** `commitPending`: đưa vào hàng đợi những thao tác còn đang chờ hết hạn hoàn tác. */
export function guardPage(queue: Queue, refresh: () => void, commitPending: () => void): void {
  if (typeof window === 'undefined') return;
  const flush = () => {
    commitPending();
    void queue.flush({ keepalive: true });
  };

  window.addEventListener('beforeunload', (event) => {
    commitPending();
    const { state, count } = queue.status();
    const waiting = state === 'saving' || count > 0;
    if (!waiting && !hasUnsaved()) return;
    if (waiting) flush();
    event.preventDefault();
    event.returnValue = '';
  });
  // Điện thoại có thể đóng ứng dụng mà không cảnh báo: gửi ngay khi bị ẩn.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
    else {
      const { state } = queue.status();
      if (state === 'saved' || state === 'error') refresh();
    }
  });
  window.addEventListener('pagehide', flush);
  // Có mạng lại: gửi phần bị giữ vì mất mạng.
  window.addEventListener('online', () => void queue.flush());
}
