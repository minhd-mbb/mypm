import { useNotice } from '../lib/notice';

/** Chỗ hiện thông báo kết quả trên thanh trạng thái. Vùng đọc luôn có sẵn để trình đọc màn hình nhận ra. */
export function FooterNotice() {
  const notice = useNotice((s) => s.notice);
  return (
    <span role="status" className="min-w-0 truncate">
      {notice && (
        <span key={notice.id} className="notice-blink font-semibold text-link">
          {notice.text}
        </span>
      )}
    </span>
  );
}
