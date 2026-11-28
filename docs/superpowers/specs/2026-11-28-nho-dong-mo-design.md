# Thiết kế: lọc giữ nguyên đóng mở, nhớ trạng thái trên trình duyệt

Ngày 2026-11-28. Trạng thái: **đã duyệt**. Yêu cầu: REQ-20261128-29 (chỉnh lọc),
REQ-20261128-32 (nhớ trạng thái, thanh bên mặc định). Chữ **(AI chọn)** đánh dấu điểm AI tự quyết.

## 1. Mục đích

Lọc và tải lại trang không làm người dùng mất chỗ đang xem.

## 2. Phương án

| Việc | Cách chọn | Cách bỏ |
|---|---|---|
| Đóng mở khi lọc | Dùng chung đúng trạng thái đóng mở đang có (chủ dự án yêu cầu) | Tự mở mọi nhánh có mục khớp (đang làm, gây mất phương hướng) |
| Nơi lưu | Mở rộng bộ nhớ tùy chọn giao diện đang có trong trình duyệt | Lưu vào database: chưa có người dùng, tốn lượt ghi |

## 3. Lọc

- Áp, đổi, bỏ bộ lọc **không đóng, mở** nhánh nào. Nhánh đang đóng có mục khớp bên trong: hiện dòng đó (mờ nếu
  không khớp) kèm nút mở; người dùng tự mở.
- Đóng, mở trong lúc lọc là thay đổi thật, còn nguyên sau khi bỏ lọc.
- Nhóm đang được làm nổi ở Danh sách (khung viền, chỉ nhóm đó hiện thông tin từ cột Trạng thái) giữ nguyên.
  Dòng đầu nhóm bị lọc mất thì tạm không có khung; bỏ lọc thì khung hiện lại.
- Mục **khớp** hiện rõ như mục chưa đóng: chữ không mờ, thanh Gantt và sự kiện lịch không làm nhạt. Áp dụng cả
  bốn view **(AI chọn)**. Cancelled vẫn gạch ngang và viền đứt **(AI chọn)**. Cấp cha không khớp vẫn mờ.

## 4. Nhớ trạng thái trên trình duyệt

| Được nhớ | Ghi chú |
|---|---|
| Đóng mở của Danh sách, Gantt, Mindmap | Riêng từng view |
| Nhóm đang được làm nổi ở Danh sách | Nhớ theo từng phạm vi **(AI chọn)** |
| View cuối cùng | Đã có |
| Phạm vi cuối cùng (mục chọn ở thanh bên) | Vào lại bằng địa chỉ gốc thì mở đúng phạm vi đó **(AI chọn)** |
| Đóng mở của cây ở thanh bên | Dùng chung cho thanh bên máy tính và menu trên điện thoại |

- Chỉ lưu trên trình duyệt đó; xóa dữ liệu trang thì mất. Hai tab: tab đổi sau cùng được nhớ.
- **Không nhớ:** bộ lọc (giữ như đã duyệt), vị trí cuộn, tháng đang xem ở Lịch, mức zoom Gantt, khung nhìn
  Mindmap.
- Dữ liệu đọc lên được kiểm tra; sai dạng thì bỏ, dùng mặc định. Mã mục không còn tồn tại thì bỏ qua.
- Mở địa chỉ có sẵn phạm vi hoặc view thì địa chỉ được ưu tiên.

## 5. Thanh bên mặc định

Mở đến Project: Space mở, thấy các Project; Project đóng, bấm mũi tên mới thấy Epic. Phạm vi đang chọn nằm
trong nhánh đóng thì không tự mở **(AI chọn)**.

## 6. Kiểm thử

Vitest và React Testing Library: lọc giữ đóng mở và nhóm làm nổi; mục khớp không mờ; lưu rồi nạp lại; dữ liệu
hỏng; thanh bên mặc định. Trình duyệt: tải lại trang ở ba view, 375px.

## 7. Ngoài phạm vi

Đồng bộ trạng thái giữa các thiết bị.
