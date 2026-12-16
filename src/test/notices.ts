/**
 * Ghi lại mọi thông báo đã hiện trong mỗi test. Thông báo tự ẩn sau NOTICE_MS, còn máy tải nặng có thể
 * tới bước kiểm muộn hơn, nên đừng đọc thông báo đang hiện; kiểm danh sách trả về ở đây.
 */
import { beforeEach } from 'vitest';
import { useNotice } from '../shared/lib/notice';

/** Gọi trong `describe` hoặc đầu file test. Mảng trả về được xóa trước mỗi test. */
export function recordNotices(): string[] {
  const shown: string[] = [];
  beforeEach(() => {
    useNotice.setState({ notice: null });
    shown.length = 0;
    // Trả về hàm hủy đăng ký để Vitest gọi sau mỗi test.
    return useNotice.subscribe(({ notice }, before) => {
      if (notice && notice !== before.notice) shown.push(notice.text);
    });
  });
  return shown;
}
