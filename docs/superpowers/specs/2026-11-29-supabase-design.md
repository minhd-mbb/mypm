# Thiết kế: chạy trên máy với database Supabase

Ngày 2026-11-29. Trạng thái: **đã duyệt**. Yêu cầu: REQ-20261129-04. Làm bước 3 mục 11 của
[đặc tả đăng nhập](../../../brd/mypm-auth-spec.md). Chưa gồm đưa lên Cloudflare.

## 1. Mục đích

Ứng dụng chạy trên máy (web và API Node) lưu vào database production trên Supabase, an toàn trước hai rủi ro:
lộ mật khẩu trên đường truyền và xóa nhầm dữ liệu.

## 2. Phương án TLS

| Cách | Đánh đổi | Chọn |
|---|---|---|
| Biến trỏ tới file chứng chỉ CA ngoài repo, luôn xác minh | Chủ dự án tải file một lần | **Chọn** |
| Đưa file CA vào repo | Đỡ cấu hình; đưa file của bên khác vào repo công khai | Không |
| `sslmode=require` | Mã hóa nhưng không xác minh máy chủ, trái đặc tả | Không |

## 3. Kết nối

- `SUPABASE_CA_FILE`: bắt buộc khi `DB_TARGET=supabase`. Thiếu hoặc không đọc được thì dừng.
- TLS luôn bật, kiểm chuỗi chứng chỉ và tên máy chủ. Cấu hình trong mã đè `sslmode` ghi trong chuỗi kết nối.
- Chuỗi chạy (pooler transaction, 6543): `prepare: false`. Chuỗi migration (pooler session, 5432): mặc định.
- `local`: như cũ, không TLS, chỉ máy này.

## 4. Quyền của từng lệnh khi `DB_TARGET=supabase`

| Lệnh | Xử lý |
|---|---|
| `npm run db:check` (mới) | Chỉ đọc, không hỏi |
| `npm run dev` | Chạy, bắt buộc đăng nhập |
| `npm run db:migrate`, `db:seed`, `user` | Phải gõ `supabase` để xác nhận, chỉ trong cửa sổ lệnh thật |
| `npm run db:seed -- --reset`, `db:rollback` | **Cấm** |
| `npm run test:db` | Vẫn chỉ database local tên `_test` |

`db:seed` (không reset) chỉ nạp khi database trống. Dữ liệu ban đầu: **nạp dữ liệu mẫu một lần** (chủ dự án
chọn cách A).

## 5. `db:check` và log

In: phiên bản PostgreSQL, bảng đang có, số mục và số tài khoản, quyền của `anon`, `authenticated`, 7 thiết lập
log ở đặc tả (đạt hay không) trên **cả hai** chuỗi kết nối. Chạy trong transaction chỉ đọc. Không in chuỗi
kết nối, tên máy, tên người dùng.

`npm run user` trên Supabase kiểm 7 thiết lập trên đúng kết nối sẽ dùng, trước khi hỏi mật khẩu; không đạt thì
dừng.

## 6. Thu hồi quyền API công khai

Chủ dự án đã tắt Data API. Thêm một lớp phòng hờ: migration thu hồi mọi quyền của `anon`, `authenticated` trên
`public.items`, `public.retired_codes` và sequence của `items`. Database không có hai role này thì bỏ qua. File
hoàn lại không cấp lại quyền.

## 7. Thứ tự đưa vào dùng

`db:check` → `db:migrate` → `db:check` → `db:seed` → `user -- create` → `dev`. Lệnh ghi do chủ dự án chạy. Một
subagent review trước lệnh ghi đầu tiên.

## 8. Ngoài phạm vi

Điểm vào Workers, Hyperdrive, header bảo mật, đo CPU; chép dữ liệu từ local; sao lưu.

## 9. Liên hệ với Cloudflare

Cấu hình ở trên chỉ dùng cho máy chạy Node. Trên Cloudflare, chuỗi kết nối và chứng chỉ khai trong Hyperdrive
(`sslmode verify-full` kèm CA đã tải lên), bộ đệm tắt; `.env.local` không được đưa lên.
