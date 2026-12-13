# Thiết kế: đường dẫn phân cấp ở Kanban, Excel và toàn màn hình cho Excel

Ngày 2026-12-13. REQ-20261213-04, -05. Chủ dự án đã duyệt. Chỉ giao diện.

## Đường dẫn
- Bên trái hàng nút status (Kanban), bên trái hàng Save (Excel).
- Đủ từ Space tới node đang chọn, kể cả khi đang lock; chưa chọn gì thì chỉ `MyPM`. Phần nào cũng là nút.
- Bấm phần ngoài vùng lock: lock chuyển sang node đó (thông báo như khi lock trên cây) rồi mới đổi phạm vi.
- Đường dẫn ở header giữ nguyên.

## Toàn màn hình (Excel)
- Nút như ở Mindmap; phủ kín cửa sổ, `FooterNotice` hiện trên thanh công cụ. Thoát bằng nút hoặc Esc; đang gõ trong
  ô thì Esc chỉ bỏ chữ đang gõ.
- Đổi node bằng đường dẫn thì vẫn toàn màn hình; rời view hoặc tải lại trang thì về bình thường.

## Cách làm đã cân nhắc
Dùng lại kiểu phủ cửa sổ của Mindmap (chọn: đơn giản, giống nhau giữa hai view) thay cho Fullscreen API của trình
duyệt (mất thanh địa chỉ, Esc do trình duyệt giữ nên đụng với Esc trong ô).
