# MyPM: Đặc tả đăng nhập (bản rút gọn)

**Trạng thái:** Đã duyệt (bản sửa ngày 2026-11-29) ·
**Stack:** Vite, React Router, Hono, Cloudflare Workers (gói Free), Hyperdrive, PostgreSQL trên Supabase

Chữ **(AI đề xuất)** đánh dấu điểm AI bổ sung, chủ dự án đổi được.

**Cập nhật 2026-12-05** ([thiết kế](../docs/superpowers/specs/2026-12-05-dang-nhap-doi-mat-khau-design.md)): có CAPTCHA tự làm,
mật khẩu tối thiểu 8, người dùng tự đổi mật khẩu, phiên bị thu hồi được báo lý do.

## 1. Mục tiêu và phạm vi
Đăng nhập bằng username/password. Không mở đăng ký: Superadmin đầu tiên tạo bằng script, các tài khoản khác do Superadmin tạo
trong ứng dụng ([quản lý user và phân quyền](../docs/superpowers/specs/2026-12-05-quan-ly-user-phan-quyen-design.md)). Địa chỉ web vẫn nằm trên Internet nên các yêu cầu bảo mật dưới đây là bắt buộc.

**Nguyên tắc:** xác thực nằm hoàn toàn trong MyPM. Cloudflare chạy web, API và Hyperdrive; Supabase chỉ chứa DB. Không dùng Supabase Auth, supabase-js, RLS, Turnstile, Cloudflare Access hay Rate Limiting. Cấu hình bí mật qua biến môi trường hoặc cấu hình của nơi deploy.

**Không làm:** đăng nhập một lần (SSO), quên mật khẩu, ticket reset, MFA, bảng nhật ký (audit log), dashboard phiên.

## 2. Phương án
| Phương án | Được / mất | Chọn |
|---|---|---|
| Qua dịch vụ đăng nhập chung bên ngoài | Một đăng nhập chung, nhưng phụ thuộc dịch vụ đó | Không (chủ dự án chốt ngày 2026-11-29) |
| Tự làm trong MyPM, viết gọn | Ít phụ thuộc, phải tự kiểm thử kỹ | **Chọn** |
| Tự làm bằng thư viện auth | Đỡ viết, thêm phụ thuộc và cấu hình | Không |

Chọn "tự làm trong MyPM" theo quyết định của chủ dự án. Chọn "viết gọn" là đề xuất, vì phạm vi nhỏ.

**Nơi băm mật khẩu:** trong PostgreSQL bằng `pgcrypto` (đã chọn). Không băm trong Worker (vượt CPU gói Free), không dùng Supabase Auth (trái định hướng). Đổi lại: thuật toán là bcrypt, mật khẩu đi tới DB qua kết nối mã hóa, và việc băm dùng CPU của database.

## 3. Kết nối DB
- Trên Cloudflare: Worker → **Hyperdrive, bộ đệm tắt** → Supabase. Workers không nối thẳng được vì chứng thư pooler thuộc CA riêng ([kết quả đo](../docs/superpowers/specs/2026-11-28-ket-qua-do-cpu.md)). Bật bộ đệm thì phiên đã thu hồi vẫn có thể được chấp nhận.
- Worker dùng `postgres` (postgres.js) qua binding `HYPERDRIVE`, cần `nodejs_compat`; không đặt chuỗi kết nối trong Worker.
- Từ máy quản trị: `SUPABASE_DATABASE_URL` (pooler transaction, `prepare: false`) và `SUPABASE_MIGRATION_URL` (pooler session) trong file môi trường không đưa vào repo.
- Mọi kết nối bắt buộc TLS. Từ máy quản trị phải xác minh bằng chứng chỉ CA của Supabase; **không tắt kiểm tra chứng chỉ** (AI đề xuất).
- Bảng đăng nhập nằm trong schema riêng `auth_app`. Tắt Data API của Supabase.
- Máy local vẫn dùng PostgreSQL local, theo [docs/DATABASE_LOCAL.md](../docs/DATABASE_LOCAL.md).

## 4. Dữ liệu (4 bảng, tạo bằng migration, có file hoàn lại)
- **users:** `id` uuid, `username` (duy nhất, lưu chữ thường, 3–64 ký tự (AI đề xuất)), `password_hash`, `role` (`superadmin`, `admin`, `user`, `viewer`; có ràng buộc ở database), `is_active`, `created_at`, `updated_at`
- **sessions:** `token_hash` (khóa chính), `user_id`, `created_at`, `last_seen_at`, `expires_at`, `revoked_reason`
- **captchas:** `id`, `answer_hash`, `ip`, `created_at`, `expires_at`
- **login_attempts:** `id`, `username` (cắt tối đa 64 ký tự), `ip`, `success`, `attempted_at`
- Index (AI đề xuất): `sessions (user_id)`, `login_attempts (username, ip, attempted_at)`, `login_attempts (ip, attempted_at)`.

## 5. Mật khẩu
- **Băm và kiểm tra trong PostgreSQL** bằng `pgcrypto`. Worker không tự băm (gói Free chỉ có 10 ms CPU).
- Migration: `create schema if not exists extensions;` rồi `create extension if not exists pgcrypto with schema extensions;` (máy local chưa có sẵn schema này).
- Tạo hoặc reset: `extensions.crypt($password, extensions.gen_salt('bf', 12))`
- Kiểm tra: `password_hash = extensions.crypt($password, password_hash)`
- Luôn truyền mật khẩu bằng tham số của câu lệnh, không ghép chuỗi SQL. Không bật log giá trị tham số.
- Log của ứng dụng và Workers không ghi thân request, câu lệnh hay tham số kèm theo lỗi database.
- Dài tối thiểu 8 ký tự, tối đa **72 byte UTF-8** (giới hạn của bcrypt). Kiểm tra theo byte và từ chối nếu vượt, không tự cắt. Không ép ký tự đặc biệt.
- Sai username hay sai mật khẩu đều báo: "Sai username hoặc password, hãy thử lại." Tài khoản bị khóa chỉ được báo
  "User cần active trước khi sử dụng, thông báo admin để thực hiện." khi mật khẩu đúng. Username không tồn tại vẫn chạy `crypt` với một hash giả cùng cost.
- Đo thời gian đăng nhập trên Supabase. Quá chậm thì báo chủ dự án, không tự hạ cost.

## 6. Phiên đăng nhập
- Token ngẫu nhiên 32 byte, DB chỉ lưu SHA-256.
- Cookie `__Host-mypm_session`: HttpOnly, Secure, SameSite=Lax, Path=/. Phải thử thật trên `http://localhost`.
- Mỗi lần đăng nhập cấp phiên mới.
- Hết hạn sau 24 giờ không hoạt động, tối đa 7 ngày. Cập nhật `last_seen_at` tối đa 5 phút một lần.
- Đăng xuất: xóa phiên và cookie. Đổi, reset mật khẩu hoặc khóa: đánh dấu thu hồi mọi phiên của user đó. Xóa phiên hết hạn ngay trong lúc xử lý đăng nhập (AI đề xuất).

## 7. Bảo vệ API và giao diện
- Một middleware Hono dùng chung (`requireUser`) kiểm tra phiên và `is_active`. Sau này thêm kiểm tra quyền tại đây.
- Áp cho **mọi** `/api/*`; ngoại lệ là `POST /api/auth/login` và `GET /api/auth/captcha`. Route mới mặc định được bảo vệ.
- Chưa đăng nhập: API trả **401, thân rỗng**, giao diện chuyển về `/login`.
- Phiên bị thu hồi mà chưa hết hạn: 401 `{"reason":"relogin"}`, chỉ còn gọi được đăng xuất; giao diện buộc đăng nhập
  lại và bỏ thay đổi chưa lưu.
- `/api/health`: chưa đăng nhập thì **không trả lại gì** (401 thân rỗng, không báo trạng thái hay tên database). Không có cookie phiên thì không truy vấn database. Đã đăng nhập thì trả như hiện nay; tên database ở đáy ứng dụng chỉ hiện sau đăng nhập.
- Phần web tĩnh không được chứa dữ liệu nội bộ.
- Không cache dùng chung (CDN, Cache API) cho phản hồi cần đăng nhập; đặt `Cache-Control: private, no-store`.
- Request thay đổi dữ liệu (gồm đăng nhập, đăng xuất) phải có `Origin` đúng địa chỉ cấu hình cho môi trường đó; giữ kiểm tra `sec-fetch-site` và content-type đang có. Không dùng GET để thay đổi dữ liệu.
- Địa chỉ quay lại sau đăng nhập chỉ nhận đường dẫn nội bộ: bắt đầu bằng đúng một `/`, không chứa `\`, khớp route đã biết.
- Tuân thủ `CLOUD_FLARE.md`. Kiểm tra phiên và cập nhật `last_seen_at` gộp trong một câu lệnh (AI đề xuất).

### 7.1. Hết phiên khi còn thay đổi chưa lưu (AI đề xuất)
- Nhận 401 khi đang lưu: **không** hoàn lại, không bỏ thay đổi đang chờ hay chữ đang gõ.
- Chuyển tới `/login` trong ứng dụng, không tải lại trang; đăng nhập xong quay lại chỗ cũ và gửi tiếp.
- Đóng hoặc tải lại trang khi còn thay đổi chưa gửi thì cảnh báo.
- Đăng xuất chủ động: gửi hết phần đang chờ trước, rồi xóa dữ liệu trong bộ nhớ của trang.

## 8. Chống dò mật khẩu
- Chặn khi 5 lần sai gần nhất của cùng username và IP nằm trong 15 phút, và lần mới nhất cách đây chưa tới 15 phút.
- Chặn tương tự khi đủ 20 lần sai của cùng IP.
- Thứ tự: ghi lần thử (đang tính là sai) bằng một lệnh commit riêng, rồi mới đếm các lần khác, để request song song không lọt. Không đặt hai bước trong cùng một transaction. Kiểm tra trước khi gọi `crypt`. Bị chặn thì trả 429.
- Lần bị chặn không tính: xóa dòng vừa ghi, để thời gian chặn không kéo dài mãi (AI đề xuất).
- Đăng nhập đúng: đánh dấu thành công và xóa các lần sai của username và IP đó (AI đề xuất).
- Trên Cloudflare lấy IP từ header `CF-Connecting-IP`; IPv6 đếm theo dải `/64`. Chạy local không tin header này, dùng một giá trị cố định (AI đề xuất).
- Xóa bản ghi cũ hơn 30 ngày ngay trong lúc xử lý đăng nhập.
- Dò từ nhiều IP vào một tài khoản không bị chặn, chỉ bị đòi mã xác nhận (mục 8.1). Chấp nhận rủi ro: mỗi IP mới vẫn có thể làm database chậm vì bcrypt.

### 8.1. CAPTCHA
- Bắt buộc ở server khi cùng username và IP đã sai ít nhất 1 lần trong 15 phút, hoặc IP đã sai ít nhất 3 lần, hoặc username đã sai ít nhất 5 lần trong 15 phút tính mọi IP.
- 5 ký tự, vẽ bằng nét SVG; dùng một lần, hết hạn sau 5 phút, DB chỉ lưu bản băm; mỗi IP tối đa 20 mã còn hạn.
- Mỗi IP lấy tối đa 10 mã mới trong một phút (`GET /api/auth/captcha` trả 429; đăng nhập sai khi hết lượt vẫn trả 401 nhưng không kèm mã mới), vì mỗi lần lấy tốn một lượt ghi database (chốt 2026-12-14).
- Thiếu mã thì từ chối trước khi kiểm mật khẩu (không tính lần sai); mã sai thì tính.

## 9. Giao diện và công cụ quản trị
- `/login`: username, password, nút hiện/ẩn mật khẩu, trạng thái đang xử lý, thông báo lỗi. Theo design system đang dùng; cần component mới thì thảo luận trước.
- Nút đăng xuất.
- Menu avatar: đổi mật khẩu (kiểm mật khẩu hiện tại, nhập mới hai lần, phải khác cũ) và đăng xuất.
- API: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` (chỉ trả `id`, `username`, `role`),
  `GET /api/auth/captcha`, `POST /api/auth/password/check`, `POST /api/auth/password`.
- Script chạy trên máy quản trị `scripts/user.ts`: `create` (tạo superadmin) và `reset-password`. Mật khẩu nhập qua prompt ẩn, không in ra, không ghi log. Ghi lên Supabase chỉ mở ở bước Supabase (hiện mã đang chặn).

## 10. Header bảo mật khi deploy
Đặt cho cả trang tĩnh và API, theo `CODING_STANDARD_AI.md` mục 6.10: `Content-Security-Policy` (gồm `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security`, `Permissions-Policy`.

## 11. Thứ tự làm
1. Khảo sát mã hiện tại, báo kế hoạch trước khi sửa.
2. Trên máy local: migration (gồm `pgcrypto`), script tạo tài khoản, đăng nhập, phiên, giao diện, bảo vệ API, chống dò.
3. Trên Supabase: mở quyền ghi có kiểm soát, chạy migration.
   - **Bắt buộc, trước khi tạo tài khoản hoặc đặt bất kỳ mật khẩu thật nào:** kiểm tra cấu hình log bằng đúng role mà Hyperdrive và script dùng. Script tự kiểm tra và từ chối nếu không đạt (AI đề xuất).
   - Chỉ đi tiếp khi đạt cả bảng dưới. Nếu khác thì dừng, báo chủ dự án chỉnh rồi kiểm tra lại.

| Thiết lập | Giá trị đạt |
|---|---|
| `log_statement` | `none` hoặc `ddl` |
| `log_min_duration_statement` | `-1` |
| `log_min_duration_sample` | `-1` |
| `log_transaction_sample_rate` | `0` |
| `log_parameter_max_length_on_error` | `0` |
| `pgaudit.log` (nếu có) | `none` |
| `auto_explain.log_min_duration` (nếu có) | `-1` |

4. Kiểm thử, deploy, đo CPU của Worker. Vượt 10 ms thì báo chủ dự án. Không đưa lên mạng công khai khi đăng nhập chưa xong.

## 12. Nghiệm thu
- [ ] Đăng nhập đúng/sai, hiện/ẩn mật khẩu, đăng xuất, reset mật khẩu bằng script hoạt động
- [ ] Chưa đăng nhập không xem được dữ liệu nội bộ, không gọi được API; `/api/health` không trả lại gì
- [ ] Phiên hết hạn hoặc `is_active = false` thì mất quyền truy cập
- [ ] Hết phiên khi còn thay đổi chưa lưu: đăng nhập lại thì thay đổi và chữ đang gõ còn nguyên
- [ ] Sai quá ngưỡng bị chặn (kể cả gửi song song), hết thời gian thì thử lại được
- [ ] Đã kiểm tra cấu hình log (mục 11, bước 3) trước khi tạo tài khoản và ghi lại kết quả
- [ ] DB không chứa mật khẩu hay token gốc; log và bundle frontend không chứa bí mật
- [ ] Request khác Origin bị từ chối; không chuyển hướng ra ngoài
- [ ] Header bảo mật có trên bản deploy
- [ ] Đã đo CPU của Worker và thời gian đăng nhập
- [ ] Chức năng cũ vẫn chạy; đã thử trên bản deploy thật
