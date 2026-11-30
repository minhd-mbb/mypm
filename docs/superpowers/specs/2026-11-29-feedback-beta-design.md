# Thiết kế: Feedback giai đoạn beta (REQ-20261129-11)

Trạng thái: chủ dự án duyệt ngày 2026-11-29.

## 1. Mục đích

Ứng dụng nội bộ đang ở giai đoạn beta. Người dùng ghi nhận xét ngay trong ứng dụng, mở lại để sửa
hoặc viết thêm. Tính năng **tạm thời**, sẽ gỡ khi phát hành rộng.

Không làm: màn hình tổng hợp, lịch sử từng lần lưu, đính kèm, gửi thông báo.

## 2. Cách làm đã chọn

Lưu trong database, mỗi người dùng một bản, Save ghi đè. Đã loại: lưu trên trình duyệt (đổi máy là
mất, không thu thập được); lưu lịch sử từng lần (vượt nhu cầu).

## 3. Hành vi

- Link **Feedback** gạch dưới, ngay sau số build ở thanh trạng thái, chỉ hiện khi đã đăng nhập. Màn
  hình hẹp: chữ bên trái bị cắt trước, link vẫn thấy.
- Popup: ô nhập lớn, giờ lưu lần cuối (nếu có), nút **Đóng** và **Save**.
- Mỗi lần mở tải lại nội dung đã lưu của người đang đăng nhập; con trỏ đặt ở cuối.
- Đang tải: khóa ô nhập và Save. Tải lỗi: báo lỗi, có **Thử lại**, Save vẫn khóa.
- Save thành công: đóng popup, thanh trạng thái báo `Đã lưu feedback`. Lỗi: giữ popup và nội dung.
- Đã sửa mà chưa lưu: Esc và bấm ra ngoài không đóng; **Đóng** bỏ phần sửa. Đang lưu: khóa hai nút.
- Tối đa 20.000 ký tự. Lưu nội dung rỗng hoặc chỉ có khoảng trắng là xóa bản đã lưu.

## 4. Dữ liệu và API

- Bảng `auth_app.feedback`: `user_id` (khóa chính, tham chiếu `users`, xóa theo), `content`,
  `updated_at`; ràng buộc độ dài. Schema riêng nên không lộ qua Data API. Migration `0004_feedback`.
- `GET /api/feedback` → `{ content, updatedAt }`; chưa có thì `""` và `null`.
- `POST /api/feedback` `{ content }` → `{ updatedAt }`; xóa thì `null`.
- Dùng chốt sẵn có: bắt buộc phiên, đúng Origin, JSON, giới hạn cỡ gói. Người dùng lấy từ phiên,
  request không chỉ định được người khác.

## 5. Cloudflare gói Free

Mỗi lần mở hoặc lưu thêm một request, một truy vấn ngoài phần kiểm phiên; gói tối đa khoảng 130 KB;
CPU và bộ nhớ không đáng kể.

## 6. Vận hành

- Chạy `npm run db:migrate` trên Supabase (chủ dự án) **trước khi** gộp vào `main`.
- Đọc feedback: Supabase Table Editor, schema `auth_app`, bảng `feedback`.

## 7. Gỡ khi phát hành rộng

Xóa `src/app/feedback/`, `server/feedback/`, tham số `action` ở `App.tsx` và `VersionFooter`, dòng
route trong `server/app.ts`, bảng trong `server/db/schema.ts` rồi sinh migration xóa bảng.
