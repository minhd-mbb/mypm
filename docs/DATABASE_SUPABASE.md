# Database Supabase (production)

Ứng dụng chạy trên máy (web và API Node) lưu vào Supabase. Dữ liệu ở đây là dữ liệu production. Đưa lên
Cloudflare: [DEPLOY_CLOUDFLARE.md](DEPLOY_CLOUDFLARE.md). Thiết kế: [specs/2026-11-29-supabase-design.md](superpowers/specs/2026-11-29-supabase-design.md).

## Chuẩn bị (một lần)

1. Trong Supabase Dashboard, tải chứng chỉ SSL (mục cài đặt Database) và lưu **ngoài** thư mục dự án.
2. Tắt **Data API** (Integrations → Data API). MyPM không dùng; bảng dự án không có RLS.
3. Điền `.env.local` (file này không commit, không gửi vào khung chat):

```text
DB_TARGET=supabase
SUPABASE_DATABASE_URL=<chuỗi pooler transaction, cổng 6543>
SUPABASE_MIGRATION_URL=<chuỗi pooler session, cổng 5432>
SUPABASE_CA_FILE=<đường dẫn file chứng chỉ>
APP_ORIGIN=http://localhost:5173
```

Kết nối luôn dùng TLS có xác minh chứng chỉ và tên máy chủ, kể cả khi chuỗi ghi `sslmode` khác.

## Thiết lập log (một lần)

Supabase mặc định bật `auto_explain` ở 10 giây, ghi cả giá trị tham số của câu lệnh chậm, có thể gồm mật
khẩu. Chủ dự án chạy trong **SQL Editor** của Supabase, trước khi tạo tài khoản:

```sql
alter role "postgres" set "auto_explain.log_min_duration" to '-1';
```

Thiết lập chỉ áp dụng cho kết nối mở sau đó, nên pooler có thể cần vài phút. `npm run db:check` phải báo
`Log: đạt`. Đánh đổi: Supabase không còn ghi kế hoạch của câu lệnh chậm. Nguồn:
[Log slow and failing queries](https://supabase.com/docs/guides/observability/log-slow-queries).

## Đưa vào dùng

Chạy theo thứ tự. Lệnh ghi hỏi xác nhận: gõ `supabase`. Chạy trong cửa sổ lệnh thật.

Khảo sát, không ghi gì (bảng, số mục, quyền, 7 thiết lập log):

```powershell
npm run db:check
```

Tạo bảng:

```powershell
npm run db:migrate
```

Khảo sát lại. Phải thấy `Quyền của role API công khai: không có` và `Log: đạt` ở cả hai kết nối trước khi đi
tiếp; lưu lại kết quả này:

```powershell
npm run db:check
```

Nạp dữ liệu mẫu (chỉ chạy được khi database trống, không xóa gì):

```powershell
npm run db:seed
```

Tạo tài khoản đăng nhập (dừng nếu thiết lập log chưa đạt):

```powershell
npm run user -- create
```

Chạy ứng dụng, mở http://localhost:5173; đáy màn hình ghi `DB: supabase`:

```powershell
npm run dev
```

## Quyền của từng lệnh

| Lệnh | Với Supabase |
|---|---|
| `db:check`, `dev` | Chạy ngay |
| `db:migrate`, `db:seed`, `user` | Gõ `supabase` để xác nhận |
| `db:seed -- --reset`, `db:rollback` | Bị cấm |
| `test:db` | Không bao giờ chạm Supabase (chỉ database local tên `_test`) |

Quay về database local: đặt `DB_TARGET=local`.

## Khi lỗi

| Thông báo | Nguyên nhân thường gặp |
|---|---|
| Thiếu biến `SUPABASE_CA_FILE`, `APP_ORIGIN` | Chưa điền `.env.local` |
| Mã `SELF_SIGNED_CERT_IN_CHAIN`, `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` | File chứng chỉ không đúng dự án |
| Mã `28P01` | Sai mật khẩu database trong chuỗi kết nối |
| Mã `CONNECT_TIMEOUT` | Mạng chặn cổng 5432, 6543, hoặc dự án Supabase đang tạm dừng |
| Log CHƯA ĐẠT | Chỉnh thiết lập nêu trong thông báo, rồi chạy lại `db:check` |

## Giới hạn đã biết

- Qua pooler cổng 6543, mỗi kết nối chỉ gửi lần lượt từng truy vấn (`max_pipeline: 1` trong
  `server/db/connect.ts`); bỏ thiết lập này thì các request đến cùng lúc làm treo API. Khi đưa lên Cloudflare phải
  kiểm lại với Hyperdrive.
- Chưa có lệnh sao lưu. Trước khi đổi schema trên dữ liệu thật, cần sao lưu từ Supabase.
- Database ở xa nên lưu và tải chậm hơn local.
