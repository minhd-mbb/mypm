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

Chọn một trong hai cách. Cả hai đều **không** chạy migration.

| Cách | Khi nào phát hành |
|---|---|
| Từ máy | Khi bạn chạy `npm run deploy` (cập nhật số phiên bản trước bằng `npm run version:stamp`) |
| Tự động từ GitHub | Mỗi lần gộp vào `main` |

### Tự động từ GitHub (Workers Builds), nối một lần

Điều kiện: đã làm xong phần "Cấu hình một lần", và `main` có mã Cloudflare. Trong dashboard: **Workers & Pages →
Worker `mypm` → Settings → Build**, nối kho GitHub rồi điền (tên mục trên dashboard có thể khác đôi chút):

| Mục | Giá trị |
|---|---|
| Nhánh production | `main` |
| Build command | `npm test` (test lỗi thì không phát hành) |
| Deploy command | `npm run cf:config -- $HYPERDRIVE_ID && npm run deploy` |
| Biến build `HYPERDRIVE_ID` | ID Hyperdrive (32 ký tự) |
| Build cho nhánh khác `main` | Tắt |

- Phải đổi Deploy command mặc định của Cloudflare (gọi thẳng Wrangler), vì repo không chứa `wrangler.jsonc`.
- Cloudflare đề nghị mở pull request để thêm cấu hình thì không nhận.
- `APP_ORIGIN` khai ở Variables and Secrets (loại **Secret**) được giữ qua các lần build.
- Chuỗi kết nối database chỉ nằm trong Hyperdrive, không khai ở phần build.
- Cloudflare được cấp quyền đọc kho GitHub.

## Quy trình cho mỗi thay đổi

1. Đặt `DB_TARGET=local` trong `.env.local`. Để `supabase` thì mọi thử nghiệm trên máy sửa dữ liệu production.
2. Lấy `main` mới nhất và tạo nhánh:

```powershell
git switch main; git pull; git switch -c feat/ten-tinh-nang
```

3. Cập nhật database local rồi phát triển, thử:

```powershell
npm run db:migrate
```

```powershell
npm run dev
```

4. Trước khi gộp: `npm test` và `npm run test:db`. Thay đổi lớn ở API thì thử thêm `npm run dev:worker`.
5. Có migration mới: sao lưu nếu migration sửa hoặc xóa dữ liệu, đặt `DB_TARGET=supabase`, chạy
   `npm run db:migrate` **trước khi gộp**, rồi đổi lại `local`. Từ lúc đó tới khi bản mới chạy, bản cũ dùng cấu
   trúc mới: thêm bảng, thêm cột thì an toàn; đổi tên, xóa phải tính trước.
6. Push, gộp vào `main` (hoặc `npm run deploy` nếu phát hành từ máy).
7. Mở bản thật, xem số build ở đáy trang đã đổi.

## Quay lại bản trước

**Cảnh báo: quay về bản có trước phân quyền (trước build 261205) thì mọi tài khoản đang active có toàn quyền.** Mã
cũ không biết level và quyền được gán, cũng không biết phiên đã bị thu hồi. Trước khi quay về bản như vậy:

1. Trong Cài đặt → Người dùng, chuyển mọi user không phải Superadmin sang inactive.
2. Trong SQL Editor của Supabase, xóa các phiên đã thu hồi để chúng không sống lại:

```sql
delete from auth_app.sessions where revoked_reason is not null;
```

```powershell
npx wrangler rollback --env-file wrangler.empty.env
```

Quay lại mã không hoàn tác thay đổi database. Mỗi phiên bản giữ bí mật của riêng nó: đừng quay về bản ở bước 5
của phần "Cấu hình một lần" (chưa có `APP_ORIGIN`), mọi API sẽ trả lỗi. Phát hành tự động đang bật thì lần gộp
sau sẽ đưa mã trên `main` lên lại: sửa hoặc hoàn tác commit lỗi trên `main`.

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

## Hiện trạng kiểm chứng

- 2026-11-29: phát hành lần đầu từ máy; chủ dự án đăng nhập được và xóa được mục trên bản thật.
- 2026-11-29: phát hành tự động khi gộp vào `main` đã chạy thành công (test, build, deploy trên Cloudflare). Lần
  đầu lỗi vì chưa khai biến build `HYPERDRIVE_ID`.
- **Chưa kiểm:** **thời gian CPU** (chủ dự án chọn bỏ phần đo),
  tải nhiều request cùng lúc trên Hyperdrive thật.
- Worker thử của đợt đo trước (`mypm-probe`) và cấu hình Hyperdrive của nó không dùng lại; xóa trong dashboard
  khi không cần.
