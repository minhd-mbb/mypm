# Quản lý user và phân quyền (đợt C) — thiết kế

Trạng thái: **đã duyệt** (2026-12-05). REQ-20261205-04. Làm sau đợt B (dùng `PasswordInput`, thu hồi phiên).
Dấu **(AI)** là điểm AI tự quyết, chủ dự án đổi được.

## 1. Mục đích và phạm vi

Superadmin tạo user, đặt level, gán Space hoặc Project, cấp lại mật khẩu. User chỉ thấy và sửa được phần được gán,
**kiểm tra ở server**.

**Không làm:** tự đăng ký, nhóm user, quyền theo từng hành động, quyền ở cấp Epic trở xuống, chia sẻ giữa user,
màn hình xem nhật ký.

## 2. Phương án phân quyền

| Cách | Được / mất | Chọn |
|---|---|---|
| Gán Space hoặc Project; level quyết định hành động | Tách được dữ liệu, dễ hiểu | **Chọn** (chủ dự án) |
| Chỉ theo level | Nhanh, không tách dữ liệu | Không |
| Ma trận Space × hành động | Linh hoạt, phức tạp | Không |

Lọc quyền bằng SQL trong API (không dùng RLS; lọc ở trình duyệt không phải bảo vệ).

## 3. Level — **(AI), cần bạn xem kỹ**

| Level | Quản lý user | Trong phạm vi được gán |
|---|---|---|
| Superadmin | Toàn bộ | Thấy và làm mọi thứ, không cần gán; **chỉ Superadmin tạo, xóa Space** |
| Admin | Không | Như User, thêm: thêm, xóa, chuyển **Project** trong Space được gán |
| User | Không | Xem, thêm, sửa, xóa từ Epic trở xuống; sửa thông tin Project |
| Viewer | Không | Chỉ xem; không check-in, không tạo việc lặp lại |

Nguyên tắc cấp level:

- Chỉ Superadmin đặt hoặc đổi level, khóa, xóa user và cấp lại mật khẩu; được tạo thêm Superadmin.
- Không tự đổi level, tự khóa hay tự xóa chính mình; luôn còn ít nhất một Superadmin đang hoạt động.
- User mới mặc định **Viewer**, chưa được gán gì (mặc định từ chối).

## 4. Phạm vi được gán

- Một user được gán nhiều Space và/hoặc nhiều Project.
- Gán Space: thấy mọi Project trong đó, kể cả Project thêm sau này.
- Gán Project: **chỉ thấy Project đó**. Space chứa nó hiện làm khung (tên, key), chỉ đọc, không lộ mô tả, Assignee;
  ngày, trạng thái, tiến độ của khung tính từ phần user thấy, nên có thể khác với người thấy cả Space.
- Chuyển mục: phải có quyền ghi ở cả cha cũ và cha mới.
- Chưa được gán gì: màn hình trống kèm câu hướng dẫn liên hệ quản trị.
- Check-in: chỉ trên mục mình thấy. Việc lặp lại, check-in, feedback vẫn là của riêng từng user.
- Hạn chế đã biết: key Space, Project duy nhất toàn hệ thống, nên báo "Key đã được dùng" cho biết có một key trùng ở
  phần không thấy được.

## 5. Màn hình (không dùng popup, theo chủ dự án)

Trong module Cài đặt, chỉ Superadmin thấy mục **Người dùng**; tải mã khi mở (lazy).

| URL | Nội dung |
|---|---|
| `/settings/users` | Danh sách: username, level, trạng thái; nút Thêm user |
| `/settings/users/new` | Tab Thông tin của user mới |
| `/settings/users/<id>/info` | Username, level, active/inactive; Lưu; Xóa user |
| `/settings/users/<id>/access` | Cây Space → Project có ô chọn; Lưu |
| `/settings/users/<id>/password` | Cấp lại mật khẩu |

- **Mỗi tab có nút Lưu riêng**, chỉ lưu nội dung tab đó. Chuyển tab khi còn thay đổi chưa lưu thì hỏi **(AI)**.
- User mới tạo chưa có mật khẩu dùng được; lưu xong chuyển sang tab Cấp lại mật khẩu **(AI)**.
- Cấp lại mật khẩu: một ô có con mắt; **Tạo ngẫu nhiên** sinh 8 ký tự chữ và số (bỏ ký tự dễ nhầm, dùng
  `crypto.getRandomValues`), điền vào ô và chép vào clipboard; **Đổi mật khẩu** mới lưu. Gõ tay cũng được (≥ 8).
- Xóa user: hộp xác nhận nêu rõ check-in, việc lặp lại, feedback của user bị xóa theo, không hoàn tác.
- Khóa tài khoản hoặc cấp lại mật khẩu thì thu hồi phiên (đợt B). Đổi quyền có hiệu lực ngay ở request kế tiếp.
- Thông báo: xác nhận lưu ở `FooterNotice`; sao chép, xóa, lỗi dùng float message 5 giây.
- Giao diện ẩn hoặc khóa thao tác không có quyền ở bốn view; server vẫn là chốt chặn.

## 6. Component mới (duyệt thiết kế là đồng ý dựng)

| Component | Vị trí | Vì sao |
|---|---|---|
| `Tabs` | `shared/ui/` | Ba tab, mỗi tab là một URL; dựng bằng liên kết, không thêm thư viện |

Danh sách user và cây chọn quyền là component riêng của Cài đặt.

## 7. Contract, dữ liệu

- Migration: ràng buộc `role` thuộc 4 giá trị; bảng `auth_app.grants (user_id, item_id)` chỉ nhận Space, Project, xóa
  theo user và theo mục; thu quyền `anon`, `authenticated`; có `.down.sql`. Tài khoản hiện có giữ `superadmin`.
  **`db:migrate` trên Supabase trước khi push.**
- API mới `/api/users` (chỉ Superadmin): danh sách, tạo, sửa, xóa, đọc và ghi quyền, đặt mật khẩu.
- API đổi: `GET /api/items` chỉ trả mục được thấy, kèm mức quyền; `POST /api/items`, `/items/batch`, `/changes` và
  `/api/checkins`, `/api/recurring` kiểm quyền trên từng mục trong cùng transaction ghi. Không có quyền và không tồn
  tại trả cùng một lỗi.
- `scripts/user.ts` giữ để tạo Superadmin đầu tiên và cứu hộ.

## 8. An toàn và giới hạn

- Rủi ro chính: sót một đường ghi hoặc đọc không kiểm quyền. Biện pháp: kiểm quyền ở một nơi dùng chung; test
  database cho từng route với từng level, gồm trường hợp bị từ chối.
- Ghi log (không có bảng nhật ký) **(AI)**: ai tạo, sửa, khóa, xóa user, đổi quyền, đặt mật khẩu cho ai. Không ghi
  mật khẩu.
- Cloudflare: lọc quyền chạy trong PostgreSQL, Worker không duyệt cây; số truy vấn mỗi request tăng tối đa 2.
  Đo CPU của `GET /api/items` sau khi deploy.

## 9. Thứ tự làm và kiểm thử

1. Schema, quy tắc quyền, lọc đọc, chặn ghi (test database trước).
2. API quản lý user. 3. Màn hình Người dùng. 4. Ẩn, khóa thao tác theo quyền ở bốn view.

Khuyến nghị: sau khi code xong đợt B và C, cho **một subagent review độc lập** phần xác thực và phân quyền (chỉ làm
khi chủ dự án đồng ý).
