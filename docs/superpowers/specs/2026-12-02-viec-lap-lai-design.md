# Thiết kế (đợt D): công việc lặp lại trên Lịch

Ngày 2026-12-02. Trạng thái: **đã duyệt** (chủ dự án duyệt ngày 2026-12-02). Chữ **(AI chọn)** đánh dấu điểm AI tự quyết hoặc đề xuất mà chủ dự
án chưa sửa; xem lại khi duyệt.

## Mục đích

Lịch dành cho các việc có tính chất lặp lại (báo cáo tuần, đối soát tháng…). Mỗi việc khai báo một lần với luật lặp;
Lịch hiện từng lần xuất hiện bằng badge viết tắt, và mỗi lần xuất hiện **đánh dấu đã làm** riêng để biết lần nào làm
rồi, lần nào còn thiếu.

## Chủ dự án đã quyết

- Nút **Thêm Công việc** cạnh nút **Hôm nay** mở panel chi tiết: Tên; Viết tắt (bắt buộc, dưới 8 ký tự, tức 1–7);
  Trạng thái (như các object khác); Assignee; Mô tả; luật lặp; Ngày bắt đầu (bắt buộc, mặc định hôm nay); Ngày kết
  thúc (không bắt buộc; sau ngày này không lặp nữa, ngày kết thúc vẫn là một lần xuất hiện nếu rơi đúng luật).
- Các kiểu lặp: hàng ngày, mỗi x ngày, hàng tuần, mỗi x tuần, thứ X hàng tháng, hàng tháng, mỗi x tháng, hàng quý, mỗi
  x quý, hàng năm. **"Thứ X hàng tháng" là theo thứ** (ví dụ thứ Hai đầu tiên, thứ Sáu cuối cùng mỗi tháng); "hàng
  tháng" là cùng ngày số với ngày bắt đầu.
- Lịch hiện mỗi lần xuất hiện bằng một badge theo viết tắt trong ngày tương ứng; bấm badge thì mở panel chi tiết.
- Lịch có thêm dạng **Tuần**: ngày chạy ngang từ T-4 đến T+10 (T là hôm nay), ngày quá khứ nền tối hơn, theo chiều dọc
  là danh sách các việc lặp lại, badge nằm ngang theo ngày.
- **Đánh dấu từng lần xuất hiện.**

## Phương án

| Điểm | Phương án | Đánh đổi | Chọn |
|---|---|---|---|
| Nhập luật lặp | **Một dòng "Lặp lại mỗi N [ngày, tuần, tháng, quý, năm]"**, tháng thêm chọn cùng ngày hay theo thứ | Mọi kiểu ở trên đều nằm trong đó, N tự do ở mọi đơn vị | AI |
| | Danh sách 11 mục cố định | N chỉ có ở vài mục, form dài | |
| | Chuỗi RRULE của iCalendar | Thêm thư viện, người dùng khó nhập | |
| Lưu lần xuất hiện | **Chỉ lưu luật; tính ngày xuất hiện bằng hàm thuần dùng chung cho web và API** | Không phình dữ liệu, đổi luật tự đúng | AI |
| | Lưu sẵn từng lần xuất hiện | Phình bảng, đổi luật phải sinh lại | |
| Lịch tháng | **Giữ FullCalendar** (đã có: nguồn sự kiện theo khoảng ngày, vẽ badge tùy ý, nút tùy chỉnh) | Phải khớp kiểu của bản 7 | AI |
| | Tự dựng lưới tháng | Thêm mã, bỏ một thư viện đang dùng | |
| Lưới tuần | **Tự dựng như Gantt** | Tự viết | AI |
| | Gói timeline của FullCalendar | Bản trả phí | |
| Đánh dấu | **Bảng dấu, mỗi dòng một lần xuất hiện** | Thêm một bảng | AI |

## Yêu cầu

### 1. Luật lặp (`domain/recurrence.ts`, thuần, dùng chung web và API)

Luật: `unit` (`day`, `week`, `month`, `quarter`, `year`), `every` (số nguyên 1–365); chỉ với `month`, `quarter`,
`year`: `monthMode` (`date` hoặc `weekday`), `weekday` (0 = Chủ nhật … 6 = thứ Bảy) và `nth` (1–4 là tuần thứ mấy,
5 là cuối cùng).

- **ngày:** mỗi `every` ngày kể từ ngày bắt đầu. **tuần:** mỗi `every` tuần, cùng thứ với ngày bắt đầu (một thứ trong
  tuần **(AI chọn)**: muốn nhiều thứ thì tạo nhiều việc).
- **tháng, quý, năm:** mỗi `every` × (1, 3, 12) tháng tính từ tháng của ngày bắt đầu. `date`: cùng ngày số với ngày
  bắt đầu, tháng ngắn hơn thì lấy ngày cuối tháng (ngày 31 → 30, 28 hoặc 29). `weekday`: thứ `weekday` của tuần thứ
  `nth`, hoặc thứ cuối cùng của tháng khi `nth` là 5; lần đầu có thể muộn hơn ngày bắt đầu.
- Chỉ nằm trong khoảng từ ngày bắt đầu đến ngày kết thúc (nếu có). Việc có trạng thái To Do hoặc In Progress thì có đủ
  các lần; **Done, Cancelled, Hold chỉ còn các lần từ hôm nay trở về trước** **(AI chọn)**.
- Hàm: `occursOn(task, date)`, `occurrencesBetween(task, from, to)` (tối đa 400 ngày một lần gọi), `nextOccurrences(task, from, count)`.

### 2. Dữ liệu (migration `0008`, có `.down.sql`)

`recurring_tasks`: `id` (text, khóa chính, mã do giao diện tạo như mục), `user_id` (uuid, chủ sở hữu, `on delete cascade`),
`name` (≤ 200, không trống), `abbr` (1–7 ký tự), `status` (5 trạng thái), `assignee` (≤ 100), `description` (≤ 10.000),
`unit`, `every`, `month_mode`, `weekday`, `nth` (các cột luật, có ràng buộc), `start_date`, `end_date` (có thể rỗng, không
trước ngày bắt đầu), `created_at`, `updated_at`.

`recurring_marks`: `task_id` (`on delete cascade`), `on_date`, `marked_at` (giờ database đặt); khóa chính `(task_id, on_date)`.

Không cấp quyền cho role API công khai (mặc định đã thu hồi ở `0003`). Xóa việc thì xóa theo dấu.

### 3. API (yêu cầu đăng nhập; mọi truy vấn chỉ thấy việc của chính người dùng)

| Gọi | Kết quả |
|---|---|
| `GET /api/recurring?from=&to=` (ngày YYYY-MM-DD, tối đa 62 ngày) | `{ tasks: [...], marks: { <mã việc>: [<ngày>, ...] } }`: mọi việc và các dấu trong khoảng |
| `POST /api/recurring` (thân đủ trường, kèm `id`) | 201 `{ task }`; gửi lại cùng `id` thì trả bản đã có (không tạo trùng) |
| `PATCH /api/recurring/<id>` (một hay nhiều trường) | 200 `{ task }`; việc không còn thì 409 kèm lý do |
| `DELETE /api/recurring/<id>` | 204 (đã mất cũng 204) |
| `PUT /api/recurring/<id>/marks/<ngày>` | 204 (đã có cũng 204); 409 khi ngày đó không phải một lần xuất hiện, ở tương lai (quá hôm nay UTC một ngày), hoặc việc không còn |
| `DELETE /api/recurring/<id>/marks/<ngày>` | 204 |

Kiểm đầu vào bằng zod, từ chối trường lạ, giá trị ngoài khoảng (`every`, `weekday`, `nth`…), ngày không tồn
tại, kết thúc trước bắt đầu; thân tối đa 70 KB (đủ cho mô tả dài nhất sau khi escape). Luật luôn có đủ các trường nên
không có "luật mâu thuẫn"; trường vô nghĩa với đơn vị đang chọn bị bỏ qua. Ngày xuất hiện do server kiểm lại bằng chính `occursOn`. Cloudflare gói Free:
mỗi gọi một hai câu truy vấn, tính ngày là phép cộng trừ ngày, không đụng giới hạn CPU, bộ nhớ, subrequest.

### 4. Lịch tháng

- Hàng nút: **Thêm Công việc**, **Hôm nay**, trước, sau; chuyển **Tháng / Tuần** bằng `SegmentedControl` ở thanh trên
  cùng.
- Mỗi lần xuất hiện là một badge viết tắt trong ô ngày (nhiều badge thì dùng "+n" của FullCalendar). Trạng thái lần
  xuất hiện: **đã làm** (`CircleCheck`, màu Done), **quá khứ chưa làm** (`CircleAlert`, màu Cancelled), **hôm nay chưa làm**
  (viền xanh), **tương lai** (xám). Không chỉ truyền đạt bằng màu: icon khác hình và `aria-label` đọc tên việc, ngày và
  trạng thái. Tooltip có tên đầy đủ.
- Bấm badge mở panel của việc kèm ngày đã bấm. Tải việc và dấu theo khoảng ngày đang xem, tải lại khi đổi tháng.

### 5. Lịch dạng Tuần

- Khung cố định T-4 … T+10 (15 ngày), cột trái dính tên việc và viết tắt, hàng cao 44px, tiêu đề ngày (thứ, `dd/MM`),
  ngày hôm nay có viền `primary`, **ngày quá khứ nền `bg-page` (tối hơn nền bảng) ở cả sáng và tối**.
- Mỗi hàng một việc: badge ở các ngày có lần xuất hiện, cùng kiểu và cùng cách bấm như Lịch tháng. Việc Done hoặc
  Cancelled không có lần nào trong khung thì ẩn **(AI chọn)**; chưa có việc nào thì hiện trạng thái rỗng kèm gợi ý.
- Có nút **Hôm nay** (cuộn cột hôm nay vào khung nhìn) và **Thêm Công việc**.

### 6. Panel việc lặp lại

- `Drawer` phải, đóng bằng nút, Esc, bấm nền. Trường: Tên (bắt buộc), Viết tắt (bắt buộc, tối đa 7 ký tự), Trạng thái
  (`SegmentedControl` năm trạng thái), Assignee, Mô tả, **Lặp lại mỗi** [N] [ngày, tuần, tháng, quý, năm], với tháng,
  quý, năm có chọn "Cùng ngày trong tháng" hoặc "Theo thứ" [thứ] [đầu tiên, thứ hai, thứ ba, thứ tư, cuối cùng],
  Ngày bắt đầu, Ngày kết thúc (có nút bỏ ngày này).
- Dòng xem trước **3 lần tới** theo luật đang nhập, để thấy ngay luật có đúng ý.
- Thanh dưới: **Save** (`primary`), **Reset** (`neutral`), **Xóa** (`danger`, hộp xác nhận nêu rằng các dấu đã làm cũng bị
  xóa; chỉ khi đã tồn tại). Save bị khóa khi tên trống, viết tắt trống hoặc dài quá 7, N ngoài 1–365, kết thúc trước bắt
  đầu. Đóng khi còn chỉnh sửa chưa lưu thì hỏi **Lưu**, **Bỏ**, **Ở lại**. Save thành công thì đóng và báo ở thanh trạng
  thái.
- Mở từ badge thì có mục **Lần ngày dd/MM/yyyy**: nêu tình trạng (đã làm, chưa làm, bỏ lỡ, chưa đến ngày) và nút
  **Đánh dấu đã làm** hoặc **Bỏ đánh dấu**; gọi API ngay, không cần Save; khóa với ngày ở tương lai. Mục này ẩn khi
  ngày đó không còn là một lần xuất hiện sau khi sửa luật.
- Panel là trạng thái của Lịch (không nằm trên URL) **(AI chọn)**.

### 7. Lưu và đồng bộ

Việc lặp lại và dấu gọi API trực tiếp như check-in, không qua hàng đợi tự lưu; màn hình chỉ đổi khi database đã nhận;
lỗi thì báo trong panel, giữ chữ đã gõ. Sửa luật: dấu cũ giữ nguyên theo ngày, ngày không còn là lần xuất hiện thì dấu
vẫn lưu trong database nhưng không hiện **(AI chọn)**. Ghi vào `docs/DATA_WRITE_POLICY.md`.

## Thành phần giao diện

- **Mới, cần chủ dự án duyệt** (module Dự án, `components/`): `RecurringPanel`, `RecurrenceField` (phần nhập luật và xem
  trước), `OccurrenceBadge` (badge dùng ở cả hai dạng Lịch), `RecurringWeek` (lưới tuần). Dùng `Drawer`, `Dialog`,
  `Button`, `SegmentedControl`, `Tooltip` có sẵn.
- **Thêm tham số cho component có sẵn:** `DateInput` thêm `allowEmpty` (ô rỗng là giá trị hợp lệ, dùng cho Ngày kết
  thúc); mặc định giữ nguyên.
- `store/recurring.ts` và `sync/recurringApi.ts`.

## Không làm, kiểm thử, tài liệu

- Không làm: nhiều thứ trong một tuần của một việc; lặp theo giờ; nhắc việc, thông báo; kéo thả badge; lọc theo Space,
  Project hay bộ lọc trạng thái ở chú giải (Lịch vẫn không chịu bộ lọc); mở rộng khung tuần ngoài T-4 … T+10; thống kê
  các lần đánh dấu; giao diện điện thoại.
- Test trước: `recurrence` (mỗi kiểu, ngày 31, năm nhuận, `nth` cuối, biên ngày bắt đầu và kết thúc, trạng thái ảnh
  hưởng lần tương lai, khoảng ngày dài); database (bảng, ràng buộc, xóa theo); API (đầu vào sai, chỉ của mình, đánh dấu
  đúng và sai ngày, gửi lại tạo cùng `id`, 401, 403, 413); giao diện (panel, xem trước, khóa Save, hỏi khi đóng, đánh dấu và
  bỏ, badge bốn trạng thái, lưới tuần: cột, nền quá khứ, hôm nay, ẩn việc đã đóng).
- Kiểm trên trình duyệt (database local, máy tính, sáng và tối, kiểu Tháng và Tuần).
- Cập nhật `BRD_myPM.md` (3.4 Lịch tháng, 3.7, mục mới), `UI-DESIGN.md` (mục 4, 5.0, 8), `DATA_WRITE_POLICY.md`,
  `TRACEABILITY.md`, `CHANGE_LOGS.md`, `version.json`; sửa các test và mô tả "Lịch chưa hiện công việc". Phát hành: chủ dự án
  migrate Supabase `0008` **trước** khi push `main`.
