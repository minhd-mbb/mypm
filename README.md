# MyPM — Quản lý dự án cá nhân

Phân cấp Space → Project → Epic → Task → Subtask, xem bằng Danh sách, Lịch tháng, Gantt và Mindmap.
Giai đoạn hiện tại: giao diện với dữ liệu giả lập, lưu trong localStorage của trình duyệt.

## Chạy

```powershell
npm install
```

```powershell
npm run dev
```

Mở http://localhost:5173. Kiểm thử: `npm test` (Vitest, React Testing Library). Build: `npm run build`.
Cập nhật số phiên bản: `npm run version:stamp`. Hướng dẫn phát triển: [AGENTS.md](AGENTS.md).

## Quy tắc ngày tháng

- Mục có con: bắt đầu = start nhỏ nhất, kết thúc = end lớn nhất của con trực tiếp. Trạng thái cũng tính từ con.
- Kéo thanh của mục cha: cả nhánh dời theo. Chỉ mục không có con mới co giãn được.

## Thao tác

| View | Thao tác |
|---|---|
| Danh sách | Mở/đóng nhánh; sửa trạng thái, ngày của mục cuối nhánh; bấm tên để mở chi tiết |
| Lịch tháng | Chọn cấp hiển thị; kéo để dời; kéo mép để đổi độ dài |
| Gantt | Zoom Ngày/Tuần/Tháng; kéo thanh hoặc mép thanh; Esc để hủy khi đang kéo |
| Mindmap | Mở/đóng nhánh; kéo nút thả lên cha khác đúng cấp để chuyển |

Trên màn hình cảm ứng, Gantt chỉ để xem và chạm để mở chi tiết.

## Cấu trúc

- `src/app/` — router và danh sách module
- `src/shared/` — component, khung bố cục, token màu, tiện ích dùng chung
- `src/modules/projects/` — quản lý dự án (`/projects/<view>`)
- `src/modules/settings/` — cài đặt (`/settings/<mục>`)

## Chưa làm

Dependency, Kanban, thêm/xóa mục, PostgreSQL và API, Supabase, Android.
