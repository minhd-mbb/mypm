# Phân quyền chức năng và chỉnh danh sách Notes — thiết kế

Ngày 2026-12-30. Chủ dự án duyệt trong phiên làm việc: phương án A, có review độc lập bằng subagent.
Mã: REQ-20261230-01 (phân quyền chức năng), REQ-20261230-02 (danh sách Notes).

## 1. Mục đích

- Superadmin chọn cho từng người được dùng chức năng nào trong năm chức năng ở thanh trái: **Dự án, Free mindmap,
  Notes, Báo cáo, Cài đặt**. Mục đích (AI hiểu, chủ dự án không sửa): người khác chỉ thấy phần được chia sẻ.
- Danh sách Notes cho biết note cập nhật lúc nào, gọn thanh công cụ và ghi rõ nhóm nút sắp xếp.

Ngoài phạm vi: quyền xem, sửa riêng theo từng chức năng; nhóm user; quyền từ Epic trở xuống; đổi ý nghĩa level.

## 2. Phương án

| | Nội dung | Đánh đổi |
|---|---|---|
| **A (chọn)** | Bật hoặc tắt từng chức năng | Gọn; quyền xem, sửa trong Dự án vẫn theo level |
| B | Không / Chỉ xem / Đầy đủ cho từng chức năng | Chồng lên level, phải kiểm từng thao tác ghi; lớn hơn nhiều |

Phương án lưu: cột `auth_app.users.blocked_modules` (danh sách **bị tắt**, mặc định rỗng). Nhờ vậy user cũ, user mới
và chức năng thêm sau này đều bật sẵn, đúng quyết định "mặc định bật cả 5". Lưu danh sách được phép thì mỗi chức năng
mới lại phải cập nhật mọi user.

## 3. Quy tắc phân quyền

- Superadmin luôn dùng được cả năm, không chỉnh được.
- Người khác: mặc định bật cả năm; Superadmin tắt từng cái. Tắt không xóa dữ liệu.
- Server là chốt chặn: request vào chức năng đã tắt bị trả **403** `Bạn không được dùng chức năng này.`, có hiệu lực ở
  request kế tiếp. Giao diện chỉ ẩn; menu của người đó cập nhật khi tải lại trang.
- Bật **Cài đặt** không mở "Người dùng" và "Ngày lễ": hai màn này vẫn chỉ Superadmin.
- Đổi mật khẩu, đăng xuất, đổi giao diện ở thanh trái và gửi feedback không phụ thuộc chức năng nào.

### 3.1. API

| Đường | Cần chức năng |
|---|---|
| `/api/mindmaps/*` | Free mindmap |
| `/api/notes/*` | Notes |
| `GET /api/items` | Dự án **hoặc** Báo cáo |
| `POST /api/items`, `/api/items/batch`, `/api/changes` | Dự án |
| `/api/recurring/*`, `/api/today/*` | Dự án |
| `GET /api/checkins/range` | Báo cáo |
| `/api/checkins` còn lại | Dự án |
| `GET /api/holidays` | Không (Dự án và Báo cáo đều đọc); ghi vẫn chỉ Superadmin |
| `/api/auth`, `/api/users`, `/api/feedback`, `/api/health` | Không (giữ quy tắc hiện có) |

`GET /api/auth/me` và đăng nhập trả thêm `modules`: danh sách chức năng được dùng.

`GET|PUT /api/users/:id/grants` thêm trường `modules` (được dùng) cạnh `itemIds`; một lần Lưu ghi cả hai trong một
transaction.

Cloudflare: không thêm request hay truy vấn (cột đọc chung trong câu lệnh phiên đang có), CPU và bộ nhớ tăng không
đáng kể.

## 4. Giao diện phân quyền

Tab **Phân quyền** thêm nhóm **Chức năng** (5 ô chọn) phía trên cây Space, Project, dùng chung nút **Lưu**. Với
Superadmin: 5 ô đã chọn và khóa, không có nút Lưu.

Ứng dụng của người bị tắt:

- Cột chức năng và menu trượt không hiện chức năng đã tắt; gõ địa chỉ thì ra trang "Không tìm thấy".
- Trang mở đầu và địa chỉ quay lại sau đăng nhập là chức năng đầu tiên được phép.
- Không còn chức năng nào: màn rỗng **Chưa được cấp chức năng nào**, kèm hướng dẫn liên hệ quản trị.
- Tắt Dự án mà còn Báo cáo: tên mục trong báo cáo là chữ thường, không còn liên kết sang Dự án. Báo cáo vẫn hiện số
  liệu công việc trong phạm vi được gán.

## 5. Danh sách Notes

```
Notes / Công việc              (📁+) (+)
Sắp xếp  [TÊN] [NGÀY SỬA]
📁 Folder con                          ⋮
📄 Họp tuần…       30/12/2026 14:05    ⋮
```

- Mỗi dòng note: ngày giờ cập nhật `dd/MM/yyyy HH:mm` (giờ máy) sau tiêu đề, căn phải; tiêu đề dài bị cắt. Folder
  không có ngày.
- **Folder mới**, **Note mới**: cùng dòng với đường dẫn folder, căn phải, chỉ icon, có tên cho trình đọc màn hình và
  nhãn nổi khi trỏ. Ẩn **Folder mới** khi đã tới cấp sâu nhất như hiện nay.
- Chữ **Sắp xếp** đứng trước hai nút **Tên**, **Ngày sửa**.
- Nút **Note mới** ở vùng "Chưa chọn note" giữ nguyên.

## 6. Triển khai

Có migration (`0020`). Phải migrate Supabase **trước** khi push: thiếu cột thì mọi phiên đăng nhập lỗi. Agent không
chạy migration lên Supabase.
