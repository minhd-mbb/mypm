# MyPM — Quản lý dự án cá nhân

Phân cấp Space → Project → Epic → Task → Subtask, xem bằng Danh sách, Lịch tháng, Gantt và Mindmap.
Giai đoạn hiện tại: web chạy local, lưu vào PostgreSQL local qua API; dữ liệu giả lập.

## Chạy

Cần Node 26 và PostgreSQL. Làm một lần theo [docs/DATABASE_LOCAL.md](docs/DATABASE_LOCAL.md): tạo
database, `.env.local`, `npm run db:migrate`, `npm run db:seed`.

```powershell
npm install
```

```powershell
npm run dev
```

Mở http://localhost:5173 (`npm run dev` chạy cả web lẫn API). Kiểm thử: `npm test` (Vitest, React
Testing Library), `npm run test:db` (cần PostgreSQL). Build: `npm run build`.
Cập nhật số phiên bản: `npm run version:stamp`. Hướng dẫn phát triển: [AGENTS.md](AGENTS.md).

## Quy tắc ngày tháng

- Mục có con: bắt đầu = start nhỏ nhất, kết thúc = end lớn nhất của con trực tiếp. Trạng thái cũng tính từ con.
- Kéo thanh của mục cha: cả nhánh dời theo. Chỉ mục không có con mới co giãn được.

## Thao tác

| View | Thao tác |
|---|---|
| Danh sách | Mở/đóng nhánh (mũi tên hoặc bấm chỗ trống của dòng); cột TT; đổi trạng thái bằng chữ chỉ thị; sửa trạng thái (mục cha chỉ đặt được To Do, Cancelled cho cả nhánh), ngày của mục cuối nhánh; bấm tên để mở chi tiết |
| Lịch tháng | Chọn cấp hiển thị; kéo để dời; kéo mép để đổi độ dài |
| Gantt | Zoom Ngày/Tuần/Tháng; kéo thanh hoặc mép thanh; Esc để hủy khi đang kéo |
| Mindmap | Mở/đóng nhánh; kéo nút thả lên cha khác đúng cấp để chuyển |

Trên màn hình cảm ứng, Gantt chỉ để xem và chạm để mở chi tiết.

## Lưu dữ liệu

Đổi trạng thái, ngày, kéo thả được tự lưu sau 5 giây; tên và mô tả lưu khi bấm **Save**. Trạng thái
lưu hiện ở đáy màn hình. Quy tắc: [docs/DATA_WRITE_POLICY.md](docs/DATA_WRITE_POLICY.md).

## Cấu trúc

- `src/app/` — router và danh sách module
- `src/shared/` — component, khung bố cục, token màu, tiện ích dùng chung
- `src/modules/projects/` — quản lý dự án (`/projects/<view>`)
- `src/modules/settings/` — cài đặt (`/settings/<mục>`)
- `server/` — API và database

## Chưa làm

Dependency, Kanban, thêm/xóa mục, đăng nhập, Supabase, đưa lên Cloudflare, Android.
