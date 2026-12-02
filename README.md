# MyPM — Quản lý dự án cá nhân

Phân cấp Space → Project → Epic → Task → Subtask, xem bằng Danh sách, Lịch tháng, Gantt và Mindmap.
Giai đoạn hiện tại: web chạy local, lưu qua API vào PostgreSQL local hoặc Supabase; dữ liệu giả lập.
Dùng Supabase: [docs/DATABASE_SUPABASE.md](docs/DATABASE_SUPABASE.md). Đưa lên Cloudflare:
[docs/DEPLOY_CLOUDFLARE.md](docs/DEPLOY_CLOUDFLARE.md).

## Chạy

Cần Node 26 và PostgreSQL. Làm một lần theo [docs/DATABASE_LOCAL.md](docs/DATABASE_LOCAL.md): tạo
database, `.env.local`, `npm run db:migrate`, `npm run db:seed`, rồi tạo tài khoản đăng nhập
(`npm run user -- create`).

```powershell
npm install
```

```powershell
npm run dev
```

Mở http://localhost:5173 (`npm run dev` chạy cả web lẫn API). Kiểm thử: `npm test` (Vitest, React
Testing Library), `npm run test:db` (cần PostgreSQL). Build: `npm run build`.
Cập nhật số phiên bản: `npm run version:stamp`. Hướng dẫn phát triển: [AGENTS.md](AGENTS.md).

## Đăng nhập

Ứng dụng chỉ dùng được sau khi đăng nhập bằng tài khoản superadmin; mở đúng địa chỉ `http://localhost:5173`.
Phiên hết sau 24 giờ không dùng, tối đa 7 ngày. Hết phiên khi còn thay đổi chưa lưu thì đăng nhập lại để gửi
tiếp. Nút đăng xuất ở cuối thanh module (điện thoại: trong menu). Quên mật khẩu:
`npm run user -- reset-password`. Đặc tả: [brd/mypm-auth-spec.md](brd/mypm-auth-spec.md).

## Quy tắc ngày tháng

- Mục có con: bắt đầu = start nhỏ nhất, kết thúc = end lớn nhất của con trực tiếp. Trạng thái cũng tính từ con.
- Kéo thân thanh của mục cha: cả nhánh dời theo.
- Đổi ngày hoặc số ngày của mục cha: các cấp dưới co giãn theo tỷ lệ và nằm trong khoảng của cha, có
  Hoàn tác 10 giây.

## Thao tác

| View | Thao tác |
|---|---|
| Danh sách | Mở/đóng nhánh bằng cách bấm chỗ trống của dòng; nút khoanh khung để tập trung vào một nhánh; cột TT; đổi trạng thái bằng chữ chỉ thị (mục cha chỉ đặt được To Do, Cancelled cho cả nhánh); sửa ngày, số ngày (gõ hoặc kéo thanh trượt 0–30) của mọi mục; chỉnh % mục cuối nhánh bằng thanh trượt; cột Check-In ghi nhật ký mỗi lần làm kèm ghi chú và xem lại lịch sử; bấm tên để mở chi tiết |
| Lịch | Công việc lặp lại: khai báo một lần (tên, viết tắt, luật lặp, ngày bắt đầu và kết thúc), hiện từng lần xuất hiện bằng badge viết tắt ở dạng Tháng và dạng Tuần (T-4 đến T+10), đánh dấu đã làm từng lần |
| Gantt | Zoom Ngày/Tuần/Tháng; kéo thanh hoặc mép thanh; Esc để hủy khi đang kéo; dải đậm trên thanh là % hoàn thành; kéo đường chia để đổi độ rộng cột Tên |
| Mindmap | Mở/đóng nhánh; kéo nút thả lên cha khác đúng cấp để chuyển; **+** tạo ngay mục con; bấm chữ tên để sửa tại chỗ, bấm chỗ khác mở chi tiết; tìm node, căn node, toàn màn hình |

Trên màn hình cảm ứng, Gantt chỉ để xem và chạm để mở chi tiết.

## Thêm và xóa

Nút **+** trên mục ở Danh sách, Gantt, Mindmap để thêm cấp dưới; nút **+** ở dòng MyPM trên thanh bên để thêm
Space. Riêng Mindmap, **+** trên Project, Epic, Task tạo ngay mục con với tên đặt sẵn. Thêm Epic, Task, Subtask có chế độ **Thêm nhiều**: mỗi dòng `tiêu đề, bắt đầu, kết thúc, số ngày`, dấu
`-`, `--` là cấp dưới; xem bảng phân tích rồi mới tạo. Nút **Xóa** nằm cuối bảng chi tiết, xóa cả cấp dưới; chỉ
Subtask hoàn tác được (10 giây).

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

Dependency, Kanban, sắp xếp mục, quản trị người dùng, Android.
