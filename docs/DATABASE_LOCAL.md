# Database local

PostgreSQL 18 bản portable tại `D:\PORTABLE\pgsql`, dữ liệu ở `D:\PORTABLE\pgsql\data`. Lệnh viết cho
PowerShell, chạy từ thư mục repo.

## Bật, tắt, kiểm tra

```powershell
D:\PORTABLE\pgsql\bin\pg_isready.exe -h 127.0.0.1 -p 5432
```

```powershell
D:\PORTABLE\pgsql\bin\pg_ctl.exe -D D:\PORTABLE\pgsql\data -l D:\PORTABLE\pgsql\logfile start
```

```powershell
D:\PORTABLE\pgsql\bin\pg_ctl.exe -D D:\PORTABLE\pgsql\data stop
```

## Tạo tài khoản và database (một lần)

Cần mật khẩu tài khoản quản trị `postgres`. Script hỏi thêm mật khẩu mới cho tài khoản `mypm`
(nhập hai lần).

```powershell
D:\PORTABLE\pgsql\bin\psql.exe -h 127.0.0.1 -U postgres -d postgres -f server/db/create-local.sql
```

Kết quả đúng liệt kê `mypm` và `mypm_test`.

## Cấu hình ứng dụng

Tạo `.env.local` từ file mẫu (lệnh không ghi đè nếu đã có), rồi mở ra điền:

```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }; notepad .env.local
```

```text
DB_TARGET=local
LOCAL_DATABASE_URL=postgresql://mypm:<mật khẩu>@127.0.0.1:5432/mypm
TEST_DATABASE_URL=postgresql://mypm:<mật khẩu>@127.0.0.1:5432/mypm_test
```

- Mật khẩu có ký tự đặc biệt phải mã hóa kiểu URL (`@` thành `%40`, `#` thành `%23`, `/` thành `%2F`,
  `:` thành `%3A`, `%` thành `%25`).
- Không gửi nội dung `.env.local` vào khung chat và không commit file này.

## Bảng và dữ liệu mẫu

Sau khi lấy mã mới có thêm migration, chạy lại `npm run db:migrate` (không mất dữ liệu).

Tạo hoặc cập nhật bảng:

```powershell
npm run db:migrate
```

Nạp dữ liệu mẫu vào database trống:

```powershell
npm run db:seed
```

Xóa dữ liệu đang có và nạp lại (mất mọi thay đổi):

```powershell
npm run db:seed -- --reset
```

Hoàn lại migration mới nhất (xóa bảng và dữ liệu của migration đó):

```powershell
npm run db:rollback
```

Đổi schema: sửa `server/db/schema.ts`, chạy `npm run db:generate`, rồi **viết thêm file `.down.sql`** cùng
tên. Test database (xóa và tạo lại bảng trong `mypm_test`):

```powershell
npm run test:db
```

## Tài khoản đăng nhập

Sau `npm run db:migrate`, tạo tài khoản (một lần). Lệnh hỏi tên và mật khẩu; mật khẩu không hiện khi gõ, cần từ
12 ký tự và tối đa 72 byte:

```powershell
npm run user -- create
```

Đổi mật khẩu (đồng thời đăng xuất mọi phiên):

```powershell
npm run user -- reset-password
```

Migration đăng nhập cài `pgcrypto` vào schema `extensions` và tạo schema `auth_app`. Không đưa mật khẩu vào
file, tham số lệnh hay khung chat.

## Chạy ứng dụng

```powershell
npm run dev
```

Chạy web (cổng 5173) và API (cổng 8787, đổi bằng `API_PORT`). API chỉ nghe trên máy này. API chỉ nhận đăng
nhập và ghi từ địa chỉ `APP_ORIGIN` (mặc định `http://localhost:5173`); mở web bằng địa chỉ khác, ví dụ
`127.0.0.1`, thì bị từ chối.

## Chuyển sang Supabase

Xem [DATABASE_SUPABASE.md](DATABASE_SUPABASE.md): cần thêm chứng chỉ, `APP_ORIGIN`, và các lệnh ghi bị giới hạn.
