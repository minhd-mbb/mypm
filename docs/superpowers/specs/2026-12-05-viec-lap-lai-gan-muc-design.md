# Việc lặp lại gán theo Space hoặc Project — thiết kế

Trạng thái: **đã duyệt** (2026-12-05). REQ-20261205-06. Bổ sung [thiết kế việc lặp lại](2026-12-02-viec-lap-lai-design.md).

## 1. Mục đích

Mỗi việc lặp lại thuộc đúng một Space hoặc một Project; Lịch chỉ hiện việc liên quan tới mục đang chọn.

## 2. Hiển thị (Lịch dạng Tháng và Tuần)

| Đang chọn | Việc gán Space A | Việc gán Project A1 (thuộc A) |
|---|---|---|
| MyPM (tất cả) | Hiện | Ẩn |
| Space A | Hiện | Ẩn |
| Project A1 hoặc Epic, Task, Subtask bên trong | Hiện | Hiện |
| Project A2 (cùng Space A) | Hiện | Ẩn |
| Space khác và bên trong | Ẩn | Ẩn |

## 3. Quy tắc

- Việc vẫn của riêng người tạo.
- Việc tạo từ trước là "Chưa gán": hiện ở mọi nơi cho tới khi được gán. Sửa chúng không bắt buộc gán. Đã gán thì không
  quay lại "Chưa gán".
- Tạo mới bắt buộc chọn **Gán cho**; mặc định là Project đang mở, hoặc Space nếu đang chọn Space, ở MyPM thì để trống.
- Chỉ gán được vào Space, Project được cấp (kiểm ở server; không có quyền và không tồn tại trả cùng một lỗi). Space khung
  không gán mới được, nhưng việc đã gán ở đó vẫn hiện và sửa được.
- Mất quyền ở mục thì việc gán ở đó ẩn khỏi Lịch (giao diện không còn mục đó).
- Xóa Space, Project thì việc lặp lại gán vào đó (của mọi người) và dấu đã làm bị xóa theo; hộp xác nhận nói rõ.
- Chuyển Project sang Space khác thì việc của Project đi theo.

## 4. Phương án

| Cách | Được / mất | Chọn |
|---|---|---|
| Một cột `item_id` trỏ tới mục | Một quy tắc cho cả hai mức, xóa theo tự động | **Chọn** |
| Hai cột `space_id`, `project_id` | Rõ loại, nhưng cần ràng buộc chỉ một cột và lệch khi chuyển Project | Không |

## 5. Dữ liệu và API

- Migration `0012_recurring_item` (có `.down.sql`): `recurring_tasks.item_id text` cho phép rỗng, khóa ngoại tới
  `items(id)` `on delete cascade`, có index. Loại Space/Project kiểm ở API. **Chạy `db:migrate` trên Supabase trước khi push.**
- `POST /api/recurring` bắt buộc `itemId`; `PATCH` nhận `itemId` (không nhận rỗng), chỉ kiểm quyền khi đổi sang mục khác.
- Lọc theo mục đang chọn làm ở giao diện; `GET /api/recurring` không thêm truy vấn. Tạo, đổi mục gán thêm một truy vấn.
