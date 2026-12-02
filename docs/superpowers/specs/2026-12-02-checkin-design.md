# Thiết kế (đợt C): check-in công việc

Ngày 2026-12-02. Trạng thái: **đã duyệt** (chủ dự án duyệt ngày 2026-12-02). Chữ **(AI chọn)** đánh dấu điểm AI tự quyết hoặc đề xuất mà chủ dự
án chưa sửa; xem lại khi duyệt.

## Mục đích

Một task có thể làm nhiều lần ở nhiều thời điểm. Mỗi lần làm, người dùng check-in kèm ghi chú ngắn để có **nhật ký
hoạt động** của từng object. Sau này chủ dự án sẽ làm màn thống kê cộng các check-in theo Epic hoặc Task để đánh
giá mức độ tham gia công việc; màn đó **không** nằm trong đợt này, nhưng dữ liệu phải sẵn sàng cho nó.

## Chủ dự án đã quyết

- Cột **Check-In** ở Danh sách, bên phải cột Chuyển, icon check. Bấm thì hiện popup nhỏ gồm: ô ghi chú một dòng
  (không bắt buộc), icon check-in, nút menu, nút **x**.
- Bấm icon check-in trong popup: object được check; icon ở Danh sách đổi sang đã check; qua ngày mới thì về ban
  đầu. Ghi chú **chỉ lưu khi bấm check-in**, vào một bảng database (người dùng, ngày giờ, ghi chú).
- Nút menu mở panel bên phải: bảng ngày giờ và ghi chú của object đó, mỗi dòng có nút xóa. Một object check-in được
  nhiều lần.
- Xóa object thì xóa theo check-in của nó (**A**).
- Dùng để tổng hợp theo cây (Epic, Task) về sau.

## Phương án

| Điểm | Phương án | Đánh đổi | Chọn |
|---|---|---|---|
| Biết "hôm nay đã check-in" | **API trả số lần check-in từ đầu ngày theo giờ máy của trình duyệt** | Một request nhỏ khi mở và khi quay lại trang | AI |
| | Tải mọi check-in về máy | Nặng dần theo thời gian | |
| | Server tính ngày theo UTC | Lệch ngày so với giờ của người dùng | |
| Gửi check-in | **Gọi API ngay, icon đổi khi database đã nhận** | Không gộp được, mỗi lần một request | AI |
| | Đưa vào hàng đợi tự lưu sau 5 giây | Cần ID từ database để xóa, dễ mất khi tắt trang | |
| Xem lịch sử | **Tải theo từng object khi mở panel** | Mỗi lần mở một request | AI |
| | Tải sẵn lịch sử của mọi object | Nặng, phần lớn không dùng | |
| Xóa object | **Xóa theo check-in (khóa ngoại `on delete cascade`)** | Dọn Subtask thì số liệu của Epic giảm | Chủ dự án |
| | Giữ lại kèm đường dẫn cha | Cần lưu thêm đường dẫn, không xem lại được | |

## Yêu cầu

### 1. Dữ liệu

Bảng `checkins` (schema `public`, migration `0007`, có `.down.sql`):

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `id` | bigint, identity | Khóa chính |
| `item_id` | text, not null | Khóa ngoại tới `items.id`, `on delete cascade` |
| `user_id` | uuid, not null | Khóa ngoại tới `auth_app.users.id`, `on delete cascade`; lấy từ phiên đăng nhập, không từ request |
| `checked_at` | timestamptz, not null, mặc định `now()` | Giờ do **server** đặt, không nhận từ request |
| `note` | text, not null, mặc định rỗng | Tối đa 500 ký tự; ràng buộc `char_length(note) <= 500` |

- Chỉ mục `(item_id, checked_at)` cho thống kê theo object và `(user_id, checked_at)` cho "hôm nay".
- Bảng mới không cấp quyền cho role API công khai của Supabase (mặc định đã thu hồi ở `0003`); vẫn chỉ API của
  MyPM đọc ghi.
- Thống kê sau này cộng theo cây hiện tại: Task chuyển sang Epic khác thì check-in cũ tính cho Epic mới
  **(AI chọn)**. Mỗi dòng giữ giờ chính xác, không gộp theo ngày.

### 2. API (Hono, yêu cầu đăng nhập, cùng cách chặn request như các route khác)

| Gọi | Thân hoặc tham số | Kết quả |
|---|---|---|
| `GET /api/checkins/today?since=<giờ ISO UTC>` | `since`: đầu ngày theo giờ máy; phải trong 48 giờ gần đây, ngoài thì 400 | `{ counts: { <mã mục>: <số lần> } }` của người dùng này từ `since` |
| `GET /api/checkins?item=<mã mục>` | | `{ rows: [{ id, at, note }], total }`, 200 lần mới nhất của người dùng này, mới trước |
| `POST /api/checkins` | `{ itemId, note }` | 201 `{ checkin: { id, at, note } }` |
| `DELETE /api/checkins/<id>` | `id` nguyên dương | 204; chỉ xóa dòng của chính người dùng; dòng không còn (hoặc của người khác) cũng trả 204 |

- Kiểm đầu vào bằng zod: `itemId` đúng dạng mã mục, `note` tối đa 500 ký tự, bỏ khoảng trắng đầu cuối, không có
  ký tự NUL, thân tối đa 4 KB, từ chối trường lạ. Mục không tồn tại (đã xóa ở tab khác) thì 409 kèm lý do.
- Mỗi gọi một câu truy vấn (lịch sử thêm một câu đếm tổng). Cloudflare gói Free: không hash, không xử lý nặng, phản
  hồi vài trăm byte đến vài chục KB; không đụng giới hạn CPU, bộ nhớ, subrequest; thêm khoảng một request mỗi lần
  mở trang và mỗi lần check-in.

### 3. Danh sách

- Cột **Check-In** sau cột Chuyển, tiêu đề viết hoa như các cột khác; dòng ngoài khung khoanh nhánh để trống như
  các cột cùng nhóm.
- Nút trong ô, `aria-haspopup="dialog"`, tên đọc `Check-in <tên mục>`. Chưa check-in hôm nay: `CircleCheck` màu phụ.
  Đã check-in hôm nay: `CircleCheckBig` màu Done; tooltip `Hôm nay đã check-in N lần` (N ≥ 1) hoặc `Check-in`. Không
  chỉ truyền đạt bằng màu: hai icon khác hình và tên đọc có số lần.
- Mọi cấp, mọi trạng thái đều có nút; mỗi mục tự có số lần, mục cha không cộng dồn từ mục con **(AI chọn)**.
- Số lần "hôm nay" tải khi mở Danh sách, khi tab hiện lại và khi qua nửa đêm giờ máy **(AI chọn)**; chưa tải được
  thì icon ở dạng chưa check và không chặn thao tác.

### 4. Popup check-in

- Radix Popover (thư viện đã có) gắn vào nút, một hàng: ô ghi chú một dòng (placeholder `Ghi chú…`, tối đa 500 ký
  tự), nút check-in (`CircleCheck`), nút lịch sử (`ScrollText`), nút **x** (`X`). Mọi nút chỉ icon có `aria-label`
  và tooltip.
- Mở ra thì focus ở ô ghi chú. **Enter** trong ô ghi chú cũng là check-in **(AI chọn)**. Esc, bấm **x** hoặc ra
  ngoài thì đóng, bỏ chữ chưa check-in.
- Check-in: gửi `POST`; đang gửi thì khóa nút; thành công thì popup đóng, icon ở Danh sách đổi, báo ở thanh trạng
  thái `Đã check-in “<tên>”` **(AI chọn)**; lỗi thì popup ở lại, giữ ghi chú, báo `Chưa lưu được. Thử lại.` (đọc
  được bằng trình đọc màn hình). Đã check-in hôm nay mà mở lại thì check-in thêm được.
- Nút lịch sử đóng popup và mở panel lịch sử của mục đó.

### 5. Panel lịch sử

- Drawer bên phải (`Drawer`, `side` phải) có tiêu đề `Check-in: <tên mục>`, bảng hai cột **Ngày giờ** (`dd/MM/yyyy
  HH:mm`, giờ máy) và **Ghi chú**, mỗi dòng một nút xóa (`Trash2`, `aria-label` nêu giờ của dòng). Mới trước.
- Xóa dòng: gọi `DELETE` ngay, không hộp xác nhận, dòng biến mất khi database đã nhận; xóa hết các dòng của hôm nay
  thì icon ở Danh sách về chưa check. Lỗi thì giữ dòng và báo **(AI chọn)**.
- Trạng thái: đang tải, rỗng (`Chưa có lần check-in nào`), lỗi kèm nút thử lại. Hiện `200 lần gần nhất / tổng N`
  khi có hơn 200 dòng. Mục bị xóa trong lúc panel mở thì panel đóng.
- Panel là trạng thái của Danh sách (không nằm trên URL) **(AI chọn)**: nút Back không đóng nó.

### 6. Lưu và đồng bộ

Check-in không đi qua hàng đợi tự lưu của `store/data.ts`: gọi API trực tiếp, không có thay đổi chờ lưu, tắt trang
không mất gì ngoài lần check-in đang gửi. Hết phiên (401) thì xử lý như các lệnh gọi khác. Ghi vào
`docs/DATA_WRITE_POLICY.md`.

## Thành phần giao diện

- **Mới, cần chủ dự án duyệt** (module Dự án, `components/`): `CheckInCell` (nút ở ô cột), `CheckInPopup`,
  `CheckInHistory`. Dùng `Popover` của Radix, `Drawer`, `Button`, `Tooltip` có sẵn.
- Store `store/checkins.ts` (số lần hôm nay, gọi API) và `sync/checkinApi.ts` (gọi API, kiểm phản hồi).

## Không làm, kiểm thử, tài liệu

- Không làm: màn thống kê; sửa ghi chú đã lưu; xuất dữ liệu; cột Check-In ở Gantt, Mindmap; xem check-in của
  người khác; hoàn tác xóa dòng; giao diện điện thoại.
- Test trước: server (database): thêm, ghi chú dài quá, xóa object kéo theo check-in, đếm hôm nay, lịch sử (thứ tự,
  giới hạn 200, tổng, chỉ của mình), xóa dòng của mình và của người khác, đầu vào sai 400, chưa đăng nhập 401, cross
  site 403; giao diện: cột và thứ tự cột, icon và tooltip, popup (Enter, Esc, x, lỗi giữ ghi chú, khóa khi đang gửi),
  panel (tải, rỗng, lỗi, xóa, đếm ngược về chưa check), qua nửa đêm, tab hiện lại.
- Kiểm trên trình duyệt (database local, máy tính, sáng và tối).
- Sửa test cũ buộc phải đổi: thứ tự cột và chỉ số ô của Danh sách; các lệnh `truncate`, `drop table` của test
  database (thêm `checkins`).
- Cập nhật `BRD_myPM.md` (mục mới), `UI-DESIGN.md` (mục 4, 5.0, 8), `DATA_WRITE_POLICY.md`, `TRACEABILITY.md`,
  `CHANGE_LOGS.md`, `version.json`. Phát hành: chủ dự án migrate Supabase `0007` **trước** khi push `main`; bản cũ
  vẫn chạy với bảng mới.
