# Thiết kế: ẩn/hiện cây thư mục, kéo thả trên Calendar

Ngày 2026-12-13. Chủ dự án đã duyệt.

## Ẩn/hiện cây thư mục (module Dự án, màn hình rộng)

- Nút ở cuối dòng tiêu đề "Dự án"; ẩn thì thanh bên trượt đi, nút mở lại ở đầu thanh trên. Nhớ trên trình duyệt.
- Điện thoại giữ menu trượt; Cài đặt không đổi.

## Kéo thả trên Calendar

- Kéo badge (Tháng) hoặc hình tròn (Tuần) sang ngày khác để đổi ngày kết thúc, giữ ngày bắt đầu. Badge bay theo con
  trỏ, ô đích sáng, thả hỏng thì trượt về.
- Người chỉ xem không kéo được. Đổi xong có Hoàn tác.
- Thả trước ngày bắt đầu: từ chối và báo. Mục cha co giãn ngày mọi cấp con như Gantt; cha chưa có ngày bắt đầu thì
  từ chối.

Cách đã cân nhắc: thả trước ngày bắt đầu thì dời cả ngày bắt đầu (bỏ, vì đổi hơn điều người dùng làm).
