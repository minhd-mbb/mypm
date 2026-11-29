# Thiết kế: đưa MyPM lên Cloudflare Workers qua Hyperdrive

Ngày 2026-11-29. Trạng thái: **đã duyệt**; chủ dự án bỏ phần đo (mục 9) khi duyệt kế hoạch. Yêu cầu: REQ-20261129-05. Làm bước 4 mục 11 của
[đặc tả đăng nhập](../../../brd/mypm-auth-spec.md). Chữ **(AI chọn)** đánh dấu điểm AI tự quyết.

## 1. Mục đích

Web và API chạy trên Cloudflare Workers gói Free, dữ liệu ở Supabase. Trên máy vẫn dùng được database local
hoặc Supabase như hiện nay.

## 2. Phương án nối database

| Cách | Đánh đổi | Chọn |
|---|---|---|
| Giữ lớp database hiện tại, nối qua Hyperdrive | Thêm một lớp cấu hình; mã truy vấn không đổi; giữ database local | **Chọn** (chủ dự án) |
| `@supabase/supabase-js` qua HTTPS | Bỏ được Hyperdrive; phải viết lại lớp database thành hàm SQL, bật Data API, giữ khóa bí mật, local cần bộ Supabase | Không; chỉ thử nếu đo không đạt |
| Workers tự mở TCP tới Supabase | Đã đo: lỗi TLS vì CA riêng | Không |

## 3. Các chế độ chạy

| Chế độ | Lệnh | API | Database |
|---|---|---|---|
| Local | `npm run dev`, `DB_TARGET=local` | Node | PostgreSQL local |
| Local nối production | `npm run dev`, `DB_TARGET=supabase` | Node | Supabase |
| Thử như Cloudflare | `npm run dev:worker` | Workers trên máy (`wrangler dev`) | **Chỉ** PostgreSQL local |
| Production | `npm run deploy` | Workers | Supabase qua Hyperdrive |

Hai chế độ đầu không đổi. `dev:worker` từ chối chuỗi kết nối không trỏ máy này (AI chọn).

## 4. Điểm vào Workers (`server/worker.ts`)

- Dùng lại `createApp`. Mỗi request mở một kết nối từ binding `HYPERDRIVE`, dùng chung cho kiểm phiên và xử
  lý, đóng sau khi trả lời (`ctx.waitUntil`). Mỗi request dựng app riêng (AI chọn); đo thấy tốn CPU thì đổi.
- Kết nối đặt `max_pipeline: 1` (AI chọn), vì lỗi treo đã gặp với pooler; thử bỏ chỉ khi đo cho thấy cần.
- `origin` lấy từ biến `APP_ORIGIN`, thiếu thì mọi request trả lỗi. `clientIp` lấy từ `CF-Connecting-IP`.
- `/api/health` báo `supabase` (đã đăng nhập mới thấy).
- Mã Workers không import file chỉ chạy trên Node (`connect.ts`, `migrate.ts`).

## 5. Cấu hình Workers

- Một Worker: `/api/*` chạy mã, còn lại là file tĩnh trong `dist/`, đường dẫn lạ trả `index.html`.
- `nodejs_compat`; binding `HYPERDRIVE`; tắt địa chỉ xem trước để chỉ có một địa chỉ công khai (AI chọn).
- Địa chỉ `workers.dev` mặc định, chưa dùng tên miền riêng (AI chọn).
- Repo công khai: commit `wrangler.example.jsonc`; `wrangler.jsonc` thật (chứa ID Hyperdrive) không commit
  (AI chọn). `APP_ORIGIN` nạp bằng `wrangler secret put`.

## 6. Hyperdrive

- **Bộ đệm tắt.** `sslmode verify-full` với CA của Supabase đã tải lên Cloudflare.
- Chuỗi kết nối: thử địa chỉ trực tiếp trước (Cloudflare khuyên dùng). Không nối được vì chỉ có IPv6 thì dùng
  pooler session cổng 5432, giới hạn tối đa 10 kết nối gốc (AI chọn). Không dùng cổng 6543.
- Role phải là role đã kiểm thiết lập log (`db:check` đạt).
- Cấu hình và Worker thử cũ của đợt đo: chủ dự án quyết định xóa; ứng dụng không dùng lại (AI chọn).

## 7. Header bảo mật

| Nơi | Cách đặt |
|---|---|
| File tĩnh | File `_headers` sinh lúc build, cùng nguồn CSP với thẻ meta đang có (AI chọn) |
| API | Middleware, chỉ trong điểm vào Workers |

`Content-Security-Policy` (thêm `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security: max-age=31536000` (không
`includeSubDomains`, AI chọn), `Permissions-Policy` tắt camera, micro, vị trí.

## 8. Phát hành

- Chủ dự án chạy `npm run deploy` từ máy (build rồi `wrangler deploy`). Không tự deploy khi gộp vào `main`
  (AI chọn). Agent chỉ chạy lệnh Cloudflare khi được đồng ý từng lần.
- Migration không chạy lúc deploy; chạy từ máy bằng lệnh hiện có, **trước** khi deploy bản cần nó.
- Quay lại bản trước: `wrangler rollback`. Rollback không hoàn tác database.
- **Bổ sung 2026-11-29:** sau lần phát hành đầu, chủ dự án hỏi phát hành tự động khi gộp vào `main`; cách làm
  (Workers Builds) là một lựa chọn, ghi ở [DEPLOY_CLOUDFLARE.md](../../DEPLOY_CLOUDFLARE.md). Không cần đổi mã.

## 9. Đo hiệu năng: đã bỏ

Chủ dự án chọn triển khai ngay, không đo trước (2026-11-29). Rủi ro còn lại: request vượt 10 ms CPU của gói
Free sẽ bị Cloudflare trả lỗi 1102. Gặp lỗi đó thì đo lại và chọn hướng (tải theo phạm vi, gói trả phí, hoặc
thử `supabase-js`).

## 10. Giới hạn gói Free

| Giới hạn | Ước lượng |
|---|---|
| CPU 10 ms | Chưa đo cho bản có đăng nhập |
| 100.000 request, 100.000 truy vấn Hyperdrive mỗi ngày | Một người dùng; mỗi request vài truy vấn |
| Bộ nhớ 128 MB | Dữ liệu đọc chuyển nguyên chuỗi JSON |
| 6 kết nối đồng thời mỗi request | Dùng một |

## 11. Thứ tự làm

1. Mã trên máy: điểm vào, header, cấu hình mẫu, `dev:worker`; thử bằng `wrangler dev` với database local.
2. Chủ dự án: đăng nhập Cloudflare, tải CA, tạo Hyperdrive, nạp `APP_ORIGIN` (theo hướng dẫn trong
   `docs/DEPLOY_CLOUDFLARE.md`).
3. Deploy, kiểm đăng nhập, header, `Origin`.

## 12. Ngoài phạm vi

Tên miền riêng, tự động deploy, sao lưu, dự án Supabase thứ hai, Cloudflare Access và dịch vụ khác, ứng dụng
Android.
