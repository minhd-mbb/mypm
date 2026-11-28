# BRD — MyPM

Tài liệu yêu cầu nghiệp vụ tổng của MyPM. Khi một chức năng đủ lớn hoặc phức tạp, tách thành file
BRD riêng trong thư mục `brd/` và để lại liên kết tại đây.

| | |
|---|---|
| Cập nhật | 2026-11-28 |
| Chủ sở hữu | Chủ dự án (người dùng chính) |

Quy ước trạng thái:

- **Đã làm** — có trong mã nguồn hiện tại.
- **Tương lai** — ý tưởng đã ghi nhận, chưa làm, chi tiết còn có thể thay đổi.
- **Đề xuất** — nội dung do AI đề xuất để lấp chỗ trống, chưa được chủ dự án duyệt.

---

## 1. Tầm nhìn và phạm vi

MyPM là **super app phục vụ nhu cầu cá nhân**. Chức năng đầu tiên là quản lý dự án; sau đó mở rộng
thêm quản trị người dùng, xác thực, nhập xuất dữ liệu, quiz, báo cáo và các chức năng khác.

Kênh sử dụng:

- **Web** trên PC và điện thoại: có **toàn bộ** chức năng.
- **Ứng dụng Android** (làm sau web): chỉ đưa lên **một phần** chức năng, danh sách chọn sau.

Quy mô dự kiến (theo `CODING_STANDARD_AI.md`): dưới 100 người dùng, dưới 50 người truy cập đồng thời.

## 2. Ràng buộc nền tảng

| Nội dung | Quyết định |
|---|---|
| Giai đoạn hiện tại | Hoàn thiện giao diện và trải nghiệm trên web tĩnh chạy local, dữ liệu giả lập |
| Database | PostgreSQL; khi đưa lên mạng dùng Supabase **chỉ để lưu trữ và truy vấn** |
| Không dùng của Supabase | Đăng nhập, phân quyền RLS, realtime, lưu file |
| Hosting dự kiến | Cloudflare (gói Free), **chỉ để host** |
| Không dùng của Cloudflare | Xác thực qua email và các dịch vụ backend khác |
| Module mới | Phải thảo luận mức độ hỗ trợ của Cloudflare trước khi làm |

Hosting ban đầu dự kiến là Vercel, đến 2026-11-28 chuyển hướng sang Cloudflare.

---

Tài liệu liên quan: [AGENTS.md](../AGENTS.md), [UI-DESIGN.md](../UI-DESIGN.md),
[CODING_STANDARD_AI.md](../CODING_STANDARD_AI.md), [QUY_TRINH_PHAT_TRIEN.md](../QUY_TRINH_PHAT_TRIEN.md),
[TRACEABILITY.md](../TRACEABILITY.md).

### 2.1. Yêu cầu phi chức năng

| Mã | Yêu cầu |
|---|---|
| NFR-01 | Dùng tốt trên trình duyệt máy tính và điện thoại, kiểm ở 375px và 1366px |
| NFR-02 | Giao diện theo `UI-DESIGN.md`: token màu riêng của MyPM, icon Lucide, sáng và tối, chữ đạt WCAG AA |
| NFR-03 | Code và an toàn thông tin theo `CODING_STANDARD_AI.md` |
| NFR-04 | Repo công khai: không chứa secret, dữ liệu thật hay nội dung của tổ chức khác |
| NFR-05 | Hiển thị số phiên bản (`Build yymmdd.hhmm`) ở đáy ứng dụng để theo dõi phiên bản |
| NFR-06 | Ưu tiên dựng sẵn và tái sử dụng component, đối tượng; component mới phải được thảo luận trước |
| NFR-07 | An toàn thông tin theo OWASP Top 10, áp dụng ngay từ lúc viết code |
| NFR-08 | Phát triển theo Superpowers (TDD); test bằng Vitest và React Testing Library |

---

### 2.2. Module và địa chỉ — Đã làm

Mỗi chức năng lớn là một module, URL dạng `<domain>/<module>/<chức năng>`.

| URL | Màn hình |
|---|---|
| `/projects/list`, `/projects/calendar`, `/projects/gantt`, `/projects/mindmap` | Bốn view dự án |
| `?scope=<id>`, `?item=<id>` | Phạm vi đang xem, mục đang mở chi tiết |
| `/settings/appearance`, `/settings/data` | Giao diện sáng tối, đặt lại dữ liệu |

- URL gốc và `/projects` chuyển tới view mở gần nhất.
- URL không tồn tại hiện trang không tìm thấy; tham số không hợp lệ bị loại khỏi URL.
- Module dự kiến sau: quản lý người dùng, quiz, báo cáo. Chưa tạo màn hình trống.

---

## 3. Quản lý dự án

### 3.1. Mô hình phân cấp — Đã làm

`Space → Project → Epic → Task → Subtask`

Mỗi mục có: tên, mô tả, ngày bắt đầu, ngày kết thúc (tính cả ngày cuối), trạng thái
(hiện tại: Chưa làm, Đang làm, Hoàn thành; mục tiêu: xem
[BRD_projects_status.md](BRD_projects_status.md)).

### 3.2. Quy tắc nghiệp vụ

> **Quy tắc trạng thái đã thay đổi ngày 2026-11-28** (6 trạng thái và cách tính mới), **chưa làm
> trong mã**. Chi tiết: [BRD_projects_status.md](BRD_projects_status.md). Khi làm xong, quy tắc mới
> thay BR-02, phần trạng thái của BR-04 và có thể ảnh hưởng BR-01, BR-03.

Các quy tắc dưới đây mô tả mã hiện tại.

| Mã | Quy tắc |
|---|---|
| BR-01 | Mục có con: bắt đầu = ngày bắt đầu nhỏ nhất, kết thúc = ngày kết thúc lớn nhất của các con trực tiếp |
| BR-02 | Mục có con: trạng thái là Hoàn thành nếu mọi con hoàn thành, Chưa làm nếu mọi con chưa làm, còn lại là Đang làm |
| BR-03 | Tiến độ = số mục cuối nhánh đã hoàn thành / tổng số mục cuối nhánh |
| BR-04 | Chỉ mục không có con mới đặt trực tiếp được ngày và trạng thái |
| BR-05 | Dời mục cha thì toàn bộ con cháu dời cùng số ngày |
| BR-06 | Ngày kết thúc không được trước ngày bắt đầu |
| BR-07 | Chỉ chuyển một mục sang cha khác đúng cấp trên liền kề; Space không chuyển được |
| BR-08 | Mục cha mất con cuối cùng thì giữ lại ngày và trạng thái đã cộng dồn |

### 3.3. Chọn phạm vi và chi tiết — Đã làm

- Thanh bên hiển thị Tất cả → Space → Project → Epic; chọn nút nào thì các view hiển thị phạm vi đó.
- Bấm vào một mục để mở bảng chi tiết: sửa tên, mô tả; sửa ngày và trạng thái theo BR-04;
  đổi ngày bắt đầu của mục cha để dời cả nhánh.

### 3.4. Views — Đã làm

| View | Yêu cầu |
|---|---|
| Danh sách | Bảng dạng cây, mở đến từng cấp; sửa trạng thái và ngày của mục cuối nhánh; cột số ngày và tiến độ |
| Lịch tháng | Chọn cấp hiển thị (mặc định Task); kéo để dời; kéo mép để đổi độ dài mục cuối nhánh |
| Gantt | Zoom Ngày, Tuần, Tháng; vạch hôm nay; kéo thanh, kéo mép; cấp trên cập nhật trong lúc kéo; Esc để hủy |
| Mindmap | Mở, đóng nhánh; zoom, kéo nền; kéo nút sang cha khác đúng cấp |

### 3.5. Giao diện và trải nghiệm — Đã làm

- Tiếng Việt, chế độ sáng và tối.
- Bố cục riêng cho điện thoại. Trên cảm ứng, Gantt chỉ để xem và chạm để mở chi tiết.

### 3.6. Dữ liệu giả lập — Đã làm

- 2 Space, 4 Project, 12 Epic, 60 Task, 240 Subtask.
- Ngày của Subtask ngẫu nhiên (seed cố định) trong 01/09/2026 – 30/11/2026.
- Thay đổi lưu trong trình duyệt; Cài đặt → Dữ liệu đưa về dữ liệu ban đầu (có xác nhận).

### 3.7. Quản lý dự án — Tương lai

| Chức năng | Mô tả |
|---|---|
| Thêm, xóa, sắp xếp mục | Tạo và xóa mục ở mọi cấp, đổi thứ tự |
| Dependency | Giữa Epic, Task, Subtask; co kéo ngày bắt đầu và kết thúc theo liên kết |
| Kanban board | Xem và kéo thả theo trạng thái |

---

## 4. Người dùng và phân quyền — Tương lai

### 4.1. Vai trò

| Vai trò | Phạm vi quyền (theo ý tưởng chủ dự án) |
|---|---|
| Superadmin | Toàn quyền ứng dụng |
| Admin | Quyền trên một số Space và một số chức năng cụ thể, theo ma trận phân quyền |
| User | Có một hoặc vài Space riêng để sử dụng |
| Viewer | Chỉ xem, theo quyền cụ thể được cấp |

### 4.2. Nguyên tắc — Đề xuất

- Quyền gồm hai chiều: **Space nào** và **chức năng nào / hành động gì** (xem, thêm, sửa, xóa,
  xuất, quản trị).
- Mặc định từ chối: không được cấp thì không có quyền.
- Mục con (Project trở xuống) thừa hưởng quyền của Space chứa nó.
- Mọi kiểm tra quyền thực hiện ở server; việc ẩn nút trên giao diện không được coi là bảo vệ.
- Ghi nhật ký thay đổi quyền.

### 4.3. Ma trận phân quyền khung — Đề xuất

| Chức năng | Superadmin | Admin | User | Viewer |
|---|---|---|---|---|
| Quản lý người dùng, vai trò | Toàn quyền | Theo ma trận | Không | Không |
| Tạo, xóa Space | Toàn quyền | Theo ma trận | Chờ quyết định | Không |
| Nội dung trong Space | Toàn quyền | Space được gán | Space riêng | Chỉ xem, theo quyền cấp |
| Nhập, xuất dữ liệu | Toàn quyền | Theo ma trận | Space riêng | Chờ quyết định |
| Cấu hình hệ thống | Toàn quyền | Không | Không | Không |

### 4.4. Câu hỏi cần chốt trước khi làm

1. Superadmin có xem được nội dung trong Space riêng của User không?
2. User có được tự tạo thêm Space riêng, và chia sẻ Space cho người khác không?
3. Một người có thể là Admin ở Space này và Viewer ở Space khác không?
4. Viewer được xem đến cấp nào: cả Space, từng Project, hay từng mục?
5. Viewer có được xuất dữ liệu không?
6. Tài khoản do quản trị tạo, hay cho phép tự đăng ký?

---

## 5. Chức năng nền tảng khác — Tương lai

| Chức năng | Mô tả | Lưu ý |
|---|---|---|
| Quản trị người dùng | Tạo, khóa, gán vai trò và Space | Web |
| Xác thực | Đăng nhập, đăng xuất, đổi mật khẩu | Tự triển khai, không dùng Supabase Auth |
| SSO | Cấp đăng nhập cho các ứng dụng cá nhân khác | Rủi ro cao; cân nhắc tách dịch vụ riêng, dùng thư viện đã kiểm chứng |
| Nhập, xuất dữ liệu | Nhập và xuất dữ liệu dự án | Định dạng chưa chốt |
| Quiz | Chức năng làm quiz | Cần BRD riêng |
| Báo cáo | Tổng hợp, biểu đồ | Cần BRD riêng |
| Ứng dụng Android | Một phần chức năng của web | Sau khi web hoàn chỉnh |

Các ràng buộc ở mục 2 áp dụng cho mọi chức năng trên.
