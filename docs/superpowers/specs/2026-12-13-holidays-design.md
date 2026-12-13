# Thiết kế: quản lý ngày lễ

Ngày 2026-12-13. REQ-20261213-10. Chủ dự án đã duyệt.

- **Dữ liệu:** bảng `holidays` (`date` khóa chính, `name` 1–100 ký tự), migration 0014; thu quyền của các role Data
  API của Supabase như các bảng khác. Ban đầu trống.
- **API** `/api/holidays`: GET cho người đã đăng nhập; POST `{from, to, name}` (tối đa 31 ngày, trùng ngày thì đổi
  tên) và DELETE `/:date` chỉ Superadmin (người khác nhận 404).
- **Màn** Cài đặt → Ngày lễ, chỉ Superadmin: thêm theo khoảng ngày kèm tên; danh sách theo năm; xóa từng ngày.
- **Dùng:** file xuất Gantt tô ô tiêu đề ngày lễ. Không tải được ngày lễ thì vẫn xuất, báo một câu.
- **Cloudflare Free:** một truy vấn nhỏ mỗi lần mở màn hoặc xuất file; không thêm dịch vụ, thư viện.

Cách đã cân nhắc: ghi ngày lễ sẵn trong mã (không cần database nhưng phải sửa mã mỗi năm; chủ dự án chọn màn quản lý).
