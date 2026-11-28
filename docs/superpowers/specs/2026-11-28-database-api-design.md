# Thiết kế — Cơ sở dữ liệu, API và đồng bộ

| | |
|---|---|
| Ngày | 2026-11-28 |
| Yêu cầu | REQ-20261128-11 |
| Duyệt | Chủ dự án duyệt ngày 2026-11-28 |

Chỗ đánh dấu **(AI chọn)** chưa được bàn; xem lại khi duyệt.

## 1. Mục đích

Dữ liệu nằm ở PostgreSQL thay vì trình duyệt: DB local để thử trước khi push, Supabase cho
production. Web và API cùng chạy trên Cloudflare. Đăng nhập làm ngay sau đợt này.

## 2. Mục tiêu và ngoài phạm vi

Mục tiêu: đổi DB bằng một biến trong `.env.local`; mọi chức năng hiện có chạy trên DB; bí mật chỉ nằm
phía API; ở trong giới hạn [CLOUD_FLARE.md](../../../CLOUD_FLARE.md).

Ngoài phạm vi: đăng nhập, phân quyền; tạo, xóa object; dùng khi mất mạng; chuyển dữ liệu đang nằm
trong trình duyệt (dữ liệu giả); dịch vụ Cloudflare khác ngoài Workers và Hyperdrive; Supabase Auth,
Data API.

Coi là thất bại nếu: bí mật lọt vào bundle hoặc repo; lệnh dành cho local chạm vào Supabase; thay đổi
mất mà người dùng không được báo (trừ trường hợp ghi đè ở mục 7.4).

**Rủi ro đã chấp nhận:** từ khi đưa lên mạng đến khi có đăng nhập, ai biết địa chỉ đều đọc và sửa được
dữ liệu. Chỉ để dữ liệu giả trong thời gian đó.

## 3. Các phương án

**Phạm vi và nơi chạy:** host và API cùng trên Cloudflare Workers (đã cân nhắc Vercel, GitHub Pages,
tách API sang nơi khác). Chủ dự án chọn Cloudflare để quản lý một nơi.

**Cách chạy trên máy:**

| Phương án | Được | Mất |
|---|---|---|
| 1. Chạy local bằng bộ giả lập Workers | Lỗi do khác môi trường lộ sớm | Phụ thuộc công cụ Cloudflare khi gỡ lỗi |
| **2. Local chạy Node, production chạy Workers** | Gỡ lỗi quen thuộc | Có thể chạy tốt trên máy nhưng hỏng khi triển khai |

**Chủ dự án chọn phương án 2**, đồng ý thêm `hono`, `@hono/node-server`, `drizzle-orm`, `drizzle-kit`,
`postgres`, `zod`, `wrangler`.

Giảm rủi ro của phương án 2: phần chung của API không dùng API riêng của Node; có lệnh kiểm gói Worker
build được và chạy thử bằng `wrangler dev` trước khi triển khai **(AI chọn)**.

## 4. Các giai đoạn

0. **Đo thử CPU (chủ dự án chọn làm trước, ngày 2026-11-28):** một Worker tối thiểu bằng Hono và
   `postgres`, có bảng thử vài trăm dòng trên Supabase, một địa chỉ đọc và một địa chỉ ghi một gói;
   triển khai thật và đo CPU. Vượt 10 ms thì dừng, chọn hướng (mục 8) trước khi viết tiếp. Bảng thử và
   Worker thử xóa sau khi đo **(AI chọn)**. Địa chỉ thử chỉ chạm bảng thử **(AI chọn)**.
1. **Local:** schema, migration, seed, API, giao diện lưu qua API.
2. **Supabase:** cùng mã, đổi biến; migration và seed lên Supabase; khóa Data API.
3. **Cloudflare:** triển khai, đo CPU thật, kiểm tra giới hạn.

Mỗi giai đoạn có kế hoạch riêng và chạy được độc lập. Thứ tự 1 đến 3 do AI đề xuất.

## 5. Cấu hình

`.env.local` (không commit) và `.env.example` (commit, không có giá trị; thêm ngoại lệ `!.env.example`
vào `.gitignore`):

| Biến | Ý nghĩa |
|---|---|
| `DB_TARGET` | `local` hoặc `supabase`. Thiếu hoặc sai thì API dừng và báo lỗi, không tự chọn |
| `LOCAL_DATABASE_URL` | PostgreSQL local, database `mypm` |
| `SUPABASE_DATABASE_URL` | Pooler chế độ transaction (cổng 6543), dùng khi chạy |
| `SUPABASE_MIGRATION_URL` | Pooler chế độ session (cổng 5432), dùng cho migration và seed |
| `API_PORT` | Mặc định `8787` |

- Không biến nào có tiền tố `VITE_`. Production dùng secret `DATABASE_URL` của Worker, chủ dự án tự nạp.
- Chủ dự án tự điền giá trị; agent không đọc, không in nội dung `.env.local` **(AI chọn)**.
- Thanh trạng thái hiện DB đang dùng (`local` hoặc `supabase`) để không nhầm **(AI chọn)**.
- PostgreSQL 18.6 tại `D:\PORTABLE\pgsql`: chỉ tạo mới database `mypm`, `mypm_test` và tài khoản riêng,
  không đụng database khác.

## 6. Dữ liệu và API

### 6.1. Bảng `items`

| Cột | Ghi chú |
|---|---|
| `uid` bigint identity, khóa chính | ID; sequence không cấp lại |
| `id` text, duy nhất | Mã chuỗi trên URL |
| `type`, `parent_id` (tham chiếu `id`) | |
| `sort_order` integer | Thứ tự giữa các con; hiện đang suy từ thứ tự lưu trong trình duyệt |
| `name`, `description` | |
| `start_date`, `end_date` date | `CHECK end_date >= start_date` |
| `status` | `CHECK` năm giá trị |
| `urgent` boolean, mặc định false | |
| `code` | Duy nhất khi có giá trị |
| `no`, `last_child_no` | Duy nhất `(parent_id, no)` |
| `updated_at` | |

Trạng thái, ngày, tiến độ, key đầy đủ của mục cha vẫn tính khi đọc bằng mã `domain/` hiện có, dùng chung
cho web và API. Migration có file `.down.sql` đi kèm.

### 6.2. API

| Địa chỉ | Việc |
|---|---|
| `GET /api/items` | Toàn bộ mục, chỉ các cột cần |
| `POST /api/changes` | Một gói thay đổi, ghi trong một transaction |
| `GET /api/health` | Sống hay không, đang dùng DB nào; không lộ chuỗi kết nối |

- Thay đổi gồm `patch` (một mục, chỉ các trường đổi, theo danh sách cho phép) và `move` (mục, cha mới).
- **Số của key khi chuyển cha do API cấp** trong transaction, khóa dòng cha, để hai thiết bị không nhận
  trùng số. Giao diện hiện số tạm rồi cập nhật theo phản hồi.
- API kiểm tra bằng `zod` và quy tắc `domain/` (cấp cha hợp lệ, ngày hợp lệ); sai thì từ chối cả gói.
- Gói tối đa 500 thay đổi; ghi bằng số câu lệnh không tăng theo số mục **(AI chọn)**.
- Chỉ cùng địa chỉ gọi được (không mở CORS); lỗi trả mã HTTP đúng, không lộ chi tiết.

### 6.2.1. Cách tải (chủ dự án chọn ngày 2026-11-28, sau ba lần đo)

`GET /api/items` trả toàn bộ mục trong **một lượt**, **database đóng gói sẵn JSON**; Worker chuyển
nguyên chuỗi, không phân tích rồi đóng gói lại ([số đo](2026-11-28-ket-qua-do-cpu.md): 318 dòng,
không mẫu nào quá 10 ms, lớn nhất 8 ms). Phương án tải theo Project đã cân nhắc, để dành.

**Ngưỡng đo lại (AI chọn):** khi số mục vượt 450 hoặc phản hồi vượt 150 KB, đo lại CPU; nếu không đạt
thì chuyển sang tải theo Project.

### 6.3. Mã nguồn **(AI chọn)**

`server/` gồm `app.ts` (Hono, chạy được cả hai nơi), `node.ts`, `worker.ts`, `db/`, `migrations/`,
`write/`. Giao diện đồng bộ ở `src/modules/projects/sync/`. `npm run dev` chạy cả web và API (web
chuyển tiếp `/api`), bằng script riêng, không thêm thư viện.

### 6.4. Dữ liệu mẫu

`npm run db:seed` nạp từ `createSeed()`, đặt sequence tiếp theo ID lớn nhất. Từ chối DB đã có dữ liệu
nếu không thêm cờ xóa; với Supabase đòi thêm cờ xác nhận riêng. Nút **Đặt lại dữ liệu** trong Cài đặt bị
bỏ, vì trên mạng chưa có đăng nhập ai cũng xóa được **(AI chọn)**.

## 7. Chính sách ghi dữ liệu

Phần này là **một mục riêng**: mã ở `sync/` (giao diện) và `server/write/` (API), tài liệu
`docs/DATA_WRITE_POLICY.md` ghi quy tắc đang áp dụng, giá trị thời gian và chỗ cần đổi khi nâng cấp.

### 7.1. Lúc gửi

| Thay đổi | Lúc gửi |
|---|---|
| Trạng thái, Urgent, ngày, kéo thả, chuyển cha | Tự động sau **5 giây** không thao tác thêm; tối đa **30 giây** kể từ thay đổi cũ nhất |
| Tên, mô tả, thông tin khác của object | Khi bấm **Save**; gửi ngay, kèm mọi thay đổi đang chờ **(AI chọn)** |

- Phân loại theo trường, không theo nơi sửa **(AI chọn)**.
- Màn hình đổi ngay; các thay đổi cùng trường của một mục được gộp.
- Chuyển tab đi nơi khác hoặc ẩn ứng dụng thì gửi ngay các thay đổi tự động, vì điện thoại có thể đóng
  mà không cảnh báo **(AI chọn)**.
- Còn thay đổi chưa lưu mà đóng tab: trình duyệt cảnh báo.
- Đóng bảng chi tiết khi có chữ chưa Save: hộp thoại **Lưu**, **Bỏ**, **Ở lại** **(AI chọn)**.

### 7.2. Thanh trạng thái

Cạnh version stamp: `Đã lưu` · `N thay đổi chờ lưu (còn X giây)` · `Đang lưu…` · `Chưa lưu được`; kèm
`DB: local` hoặc `DB: supabase`.

### 7.3. Lỗi

- Gói tự động lỗi: tải lại dữ liệu từ DB (không được thì dùng bản đã xác nhận gần nhất), bỏ cả các thay
  đổi đang chờ phía sau vì chúng có thể dựa trên gói lỗi, và báo rõ **(AI chọn)**. Không tự gửi lại.
- Lưu chữ lỗi: giữ nguyên chữ đã gõ, đánh dấu chưa lưu, có nút **Thử lại**.

### 7.4. Xung đột

**Ai lưu sau thì thắng**, theo từng trường được gửi; không báo. Ứng dụng tải lại dữ liệu khi mở, khi
quay lại tab mà không còn thay đổi chờ **(AI chọn)**, và sau khi lưu lỗi.

Khi nâng cấp: thêm cột phiên bản và từ chối bản cũ; đổi trong `server/write/`.

### 7.5. Lưu trong trình duyệt

Dữ liệu dự án không còn lưu ở `localStorage`; chỉ giữ tùy chọn giao diện. Thay đổi đang chờ không được
lưu xuống máy **(AI chọn)**. Không có mạng thì thấy màn hình lỗi kèm nút thử lại.

## 8. Cloudflare

- Một Worker phục vụ file tĩnh và `/api/*`.
- **Đổi ngày 2026-11-28 (chủ dự án chọn):** nối Supabase qua **Hyperdrive**, vì đo thử cho thấy Workers
  không nối thẳng được ([kết quả](2026-11-28-ket-qua-do-cpu.md)). Hyperdrive dùng chuỗi kết nối trực
  tiếp, **tắt bộ đệm** để không đọc dữ liệu cũ; mã dùng `postgres` với `nodejs_compat`. Production
  không cần secret `DATABASE_URL` trong Worker; `SUPABASE_DATABASE_URL` chỉ dùng khi chạy trên máy.
- Đo CPU thật của `GET /api/items` và `POST /api/changes`. Vượt 10 ms thì **dừng, báo chủ dự án** kèm
  phương án (gói trả phí, chia nhỏ dữ liệu).
- Mỗi lần giao mã API kèm đánh giá giới hạn theo mục 6 của `CLOUD_FLARE.md`.
- Việc chủ dự án tự làm: đăng nhập Cloudflare, nạp secret, khóa Data API của Supabase.

## 9. Kiểm thử

- Vitest: hàng đợi đồng bộ (5 giây, 30 giây, gộp, lỗi) bằng thời gian giả; API và `server/write/` với
  database `mypm_test`; kiểm tra đầu vào xấu; hai lần chuyển cha đồng thời không trùng số.
- React Testing Library: nút Save, hộp thoại chữ chưa lưu, thanh trạng thái.
- Migration lên và xuống trên local. Không chạy test trên Supabase.
- Thủ công: bốn view trên DB local; tắt API giữa chừng; hai tab cùng sửa.

## 10. Tài liệu cập nhật cùng

`AGENTS.md` (giai đoạn, lệnh, cấu trúc), BRD, `TRACEABILITY.md`, `CHANGE_LOGS.md`, `README.md`,
`docs/DATA_WRITE_POLICY.md`, `version.json`.

## 11. Để người làm quyết

Tên hàm, chia file trong `server/` và `sync/`, thư viện validate dùng thế nào, cách chạy TypeScript của
server trên Node (cần thêm thư viện thì hỏi chủ dự án trước).
