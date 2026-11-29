# Đưa MyPM lên Cloudflare

Web và API chạy trên Cloudflare Workers (gói Free), database là Supabase, nối qua Hyperdrive. Thiết kế:
[specs/2026-11-29-cloudflare-design.md](superpowers/specs/2026-11-29-cloudflare-design.md).

## Các chế độ chạy

Cùng một mã nguồn; chọn chế độ bằng lệnh và cấu hình.

| Chế độ | Lệnh | Database | Cấu hình lấy từ |
|---|---|---|---|
| Local | `npm run dev` với `DB_TARGET=local` | PostgreSQL local | `.env.local` |
| Local nối production | `npm run dev` với `DB_TARGET=supabase` | Supabase | `.env.local` |
| Thử như Cloudflare | `npm run dev:worker` (http://localhost:8790) | Chỉ PostgreSQL local | `wrangler.example.jsonc`, `.env.local` |
| Production | `npm run deploy` | Supabase | `wrangler.jsonc`, Cloudflare |

`.env.local` không được đưa lên Cloudflare.

## Trước khi bắt đầu

Database Supabase đã có bảng và tài khoản đăng nhập, `npm run db:check` báo `Log: đạt`
([DATABASE_SUPABASE.md](DATABASE_SUPABASE.md)). Tài khoản trên bản deploy chính là tài khoản đó.

## Cấu hình một lần

Chạy từ thư mục dự án, trong cửa sổ lệnh. Không gửi chuỗi kết nối vào khung chat. Mọi lệnh Wrangler kèm
`--env-file wrangler.empty.env` (file rỗng trong repo), để Wrangler không tự đọc `.env.local`.

1. Đăng nhập Cloudflare:

```powershell
npx wrangler login --env-file wrangler.empty.env
```

2. Tải chứng chỉ CA của Supabase lên; ghi lại **ID chứng chỉ** được trả về:

```powershell
npx wrangler cert upload certificate-authority --ca-cert "<đường dẫn file chứng chỉ>" --name mypm-supabase-ca --env-file wrangler.empty.env
```

3. Tạo Hyperdrive, **tắt bộ đệm**, xác minh chứng chỉ. Lấy chuỗi **Direct connection** ở nút Connect của
   Supabase; mật khẩu có ký tự đặc biệt phải mã hóa kiểu URL (`@` thành `%40`, `#` thành `%23`). Thay
   `<ID chứng chỉ>`. Lệnh hỏi chuỗi kết nối để nó không nằm trong lịch sử lệnh, rồi xóa biến; chuỗi vẫn **hiện
   trên màn hình** khi dán, nên đừng chạy lúc chia sẻ màn hình. Muốn tránh hẳn thì tạo Hyperdrive trong
   dashboard (Storage & databases → Hyperdrive) với cùng thiết lập:

```powershell
$chuoi = Read-Host "Chuỗi kết nối"; npx wrangler hyperdrive create mypm --connection-string="$chuoi" --ca-certificate-id <ID chứng chỉ> --sslmode verify-full --caching-disabled --env-file wrangler.empty.env; Remove-Variable chuoi
```

   Không nối được (địa chỉ trực tiếp chỉ có IPv6) thì chạy lại với chuỗi **Session pooler** (cổng 5432) và thêm
   `--origin-connection-limit 10`. Không dùng cổng 6543. Ghi lại **ID Hyperdrive** (32 ký tự).

4. Tạo file cấu hình (không commit):

```powershell
npm run cf:config -- <ID Hyperdrive>
```

5. Phát hành lần đầu; ghi lại địa chỉ `https://….workers.dev` được in ra:

```powershell
npm run deploy
```

6. Khai địa chỉ đó (không có dấu `/` ở cuối). Trước bước này mọi API trả "Máy chủ chưa được cấu hình":

```powershell
npx wrangler secret put APP_ORIGIN --env-file wrangler.empty.env
```

## Kiểm sau khi phát hành

- Mở địa chỉ: thấy trang đăng nhập; đăng nhập được; đáy ghi `DB: supabase`.
- Sửa một mục, tải lại trang: thay đổi còn.
- Đăng xuất, mở lại địa chỉ: chỉ thấy trang đăng nhập.

Kiểm header và chốt chặn; thay `<địa chỉ>` (trong PowerShell phải gõ `curl.exe`).

Trang phải có `content-security-policy` (gồm `frame-ancestors`) và `strict-transport-security`:

```powershell
curl.exe -sI <địa chỉ>/login
```

Chưa đăng nhập phải nhận `401` và không có nội dung:

```powershell
curl.exe -si <địa chỉ>/api/items
```

Request ghi từ địa chỉ khác phải nhận `403`:

```powershell
curl.exe -si -X POST -H "Origin: https://khac.example" <địa chỉ>/api/auth/login
```

## Phát hành các lần sau

Chạy migration trước nếu bản mới cần (`npm run db:migrate` với `DB_TARGET=supabase`), rồi `npm run deploy`.
Cập nhật số phiên bản trước đó bằng `npm run version:stamp`. Quay lại bản trước:

```powershell
npx wrangler rollback --env-file wrangler.empty.env
```

Quay lại mã không hoàn tác thay đổi database. Mỗi phiên bản giữ bí mật của riêng nó: đừng quay về bản ở bước 5
(chưa có `APP_ORIGIN`), mọi API sẽ trả lỗi.

## Khi lỗi

Xem log trực tiếp:

```powershell
npx wrangler tail --env-file wrangler.empty.env
```

| Dấu hiệu | Nguyên nhân thường gặp |
|---|---|
| Trang báo `Không kết nối được`, API trả "Máy chủ chưa được cấu hình" | Chưa khai `APP_ORIGIN` hoặc sai dạng |
| Đăng nhập báo địa chỉ không được phép | `APP_ORIGIN` khác địa chỉ đang mở |
| API trả 500 | Hyperdrive không nối được Supabase: kiểm chuỗi kết nối, chứng chỉ, mật khẩu |
| Lỗi 1102 | Request vượt 10 ms CPU của gói Free |
| `npm run deploy` báo chưa có `wrangler.jsonc` | Chạy bước 4 |

## Chưa kiểm chứng

Mã đã thử bằng bộ chạy Workers trên máy với database local. **Chưa** thử trên Cloudflare thật, qua Hyperdrive
thật, và **chưa đo CPU** (chủ dự án chọn bỏ phần đo). Worker thử của đợt đo trước (`mypm-probe`) và cấu hình
Hyperdrive của nó không dùng lại; xóa trong dashboard khi không cần.
