# Coding Standard — MyPM

Chuẩn viết code cho người và AI agent: TypeScript, React, Vite, API (Hono, từ giai đoạn 2), SQL
(PostgreSQL, Drizzle), deploy lên Cloudflare.

Quy mô: dưới 100 người dùng, dưới 50 người truy cập đồng thời.

Mục tiêu: code chạy đúng, build thành công, không lỗi type, không mắc lỗi bảo mật phổ biến
(OWASP Top 10) ở mức phù hợp quy mô.

---

## 1. Quy định chung

1. **Không hardcode secret** (API key, mật khẩu, chuỗi kết nối). Đọc từ biến môi trường và báo chủ
   dự án khi phát sinh biến mới.
2. **Xử lý lỗi rõ ràng**, không `catch` rỗng.
3. **Validate dữ liệu đầu vào** từ người dùng, API, database và **localStorage**.
4. **Không magic number/string**: đặt hằng số có tên.
5. **Đặt tên rõ ràng**, nhất quán với codebase.
6. **DRY và một trách nhiệm**: mỗi hàm, module làm một việc; không chép logic.
7. **Không log dữ liệu nhạy cảm.**
8. **Theo pattern sẵn có** trước khi đưa phong cách mới.
9. **Format và lint** bằng công cụ của dự án khi đã cấu hình.
10. **Comment** phần logic khó, giải thích lý do; không comment điều hiển nhiên. Viết tiếng Việt.
11. **Không tự thêm dependency**: nêu lý do, được đồng ý rồi mới thêm.

---

## 2. TypeScript

- Bật `strict`. Không tắt để né lỗi.
- Không để tham số `any` ngầm; không dùng `any` để cho qua lỗi. Chưa biết kiểu thì dùng `unknown`
  rồi thu hẹp. Chỉ chấp nhận `any` khi kiểu của thư viện bên ngoài bắt buộc.
- Khai báo `interface`/`type` cho props, dữ liệu API và database, state, tham số hàm.
- Kiểu dùng chung đặt một nơi (kiểu nghiệp vụ trong `domain/types.ts` của module), import bằng
  `import type`.
- Khởi tạo rỗng phải có kiểu: `useState<Item[]>([])`.
- Xử lý `null`/`undefined` bằng `?.`, `??` hoặc `if`. Hạn chế `!`; chỉ dùng khi chắc chắn và rõ lý do.
- Hàm export hoặc logic phức tạp khai báo kiểu trả về.
- Event handler dùng đúng kiểu của React.
- Tên file khi import phải khớp chữ hoa, chữ thường (môi trường build phân biệt).
- Ngày dùng chuỗi `YYYY-MM-DD` và hàm trong `src/shared/lib/dates.ts`; không tính ngày theo múi giờ máy.

## 3. React và Vite

- Component dạng hàm, props có kiểu.
- Không mutate state; tạo object, array mới.
- Không gọi hook trong điều kiện hoặc vòng lặp. Khai báo đủ phụ thuộc của effect.
- Giá trị suy ra được thì tính khi render (`useMemo` khi tốn kém), không đồng bộ bằng effect.
- Gỡ event listener, timer trong hàm dọn dẹp của effect.
- Chỉ lấy phần state cần dùng từ store (selector) để tránh render thừa.
- Tải chậm (`lazy`) các view dùng thư viện nặng.
- Biến `VITE_*` được đóng vào bundle và **công khai**; không đặt secret ở đó.

### 3.1. Tái sử dụng

- Trước khi viết mới, tìm component, hook, hàm, kiểu đã có.
- Màn hình **ghép** từ component dùng chung; không tự dựng lại nút, ô nhập, popup, bảng bằng thẻ và
  class thô.
- Biến thể khác nhau của cùng một thứ là **tham số** (ví dụ `variant`, `size`, danh sách `actions`),
  không phải bản sao component.
- Component dùng chung không phụ thuộc store hay nghiệp vụ của một module; nhận dữ liệu và hàm xử lý
  qua props.
- Props có kiểu chặt: dùng union để không tạo được tổ hợp vô nghĩa. Giá trị mặc định là trường hợp
  phổ biến và an toàn.
- Cho ghép nội dung qua `children` thay vì thêm cờ boolean cho từng trường hợp riêng.
- Component mới: thảo luận trước (`UI-DESIGN.md` mục 5).
- Hộp thoại, drawer, menu, tooltip: dựng trên **Radix UI** (không kèm giao diện). Chỉ tự viết khi
  thư viện chuẩn chưa hỗ trợ, và phải thảo luận trước.

### 3.2. Module

- Mỗi module ở `src/modules/<id>/`, khai báo `ModuleDefinition` trong `index.ts` và đăng ký tại
  `src/app/modules.ts`.
- Module tự khai báo route chức năng; tải chậm bằng `lazy`.
- Module chỉ import module khác qua `index.ts` của nó. `src/shared/` không import module.
- Trạng thái điều hướng (view, phạm vi, mục đang mở) lấy từ URL, không lưu bản sao trong store.

### 3.3. Kiểm thử

| Đối tượng | Công cụ | File |
|---|---|---|
| Quy tắc nghiệp vụ, hàm thuần | Vitest | `*.test.ts` cạnh mã |
| Component, màn hình | React Testing Library, `user-event`, `jest-dom` (môi trường jsdom) | `*.test.tsx` cạnh mã |

- Viết test trước, chạy để thấy fail đúng lý do, rồi mới viết mã.
- Test theo hành vi người dùng thấy: tìm phần tử bằng vai trò và tên (`getByRole`), không bằng class
  CSS hay cấu trúc nội bộ.
- Dùng `userEvent` cho thao tác; không gọi thẳng hàm xử lý.
- Chỉ mock ranh giới bên ngoài (thời gian, mạng); không mock component đang được kiểm.
- Test độc lập với nhau; không phụ thuộc ngày hiện tại hay thứ tự chạy.
- jsdom không dựng bố cục: kéo thả, kích thước, cuộn phải kiểm trên trình duyệt thật. Khi cần tự
  động hóa các phần này thì thảo luận thêm công cụ (ví dụ Playwright).
- Cấu hình: `vitest.config.ts`, `src/test/setup.ts`.

## 4. API (từ giai đoạn 2)

Đọc [CLOUD_FLARE.md](CLOUD_FLARE.md) trước khi viết API; thứ tự ưu tiên khi khác nhau: `AGENTS.md`
mục 4.

- Trình duyệt không kết nối thẳng database.
- Validate request (params, query, body) bằng schema trước khi xử lý; thư viện validate chốt khi
  bắt đầu giai đoạn 2.
- Response có kiểu thống nhất; lỗi có mã HTTP đúng và thông báo không lộ chi tiết hệ thống.
- Code phải chạy được trên Cloudflare Workers: không giả định có đầy đủ API của Node.js, không ghi
  file lên đĩa, không dựa vào biến trong bộ nhớ giữa các request.
- Gói Free giới hạn CPU mỗi request: không làm xử lý nặng trên server; kiểm tra giới hạn hiện hành
  trước khi thiết kế.

## 5. SQL và Drizzle

- Không `SELECT *` trong code production.
- Luôn dùng tham số hóa (query builder của Drizzle hoặc parameter binding); không nối chuỗi.
- Tên bảng, cột dạng `snake_case`; bảng dùng số nhiều.
- Index cho cột hay dùng trong `WHERE`, `JOIN`, `ORDER BY`, nhất là khóa ngoại.
- Mỗi migration có chiều lên và file rollback `.down.sql` viết kèm. Không sửa migration đã chạy
  trên production; tạo migration mới.
- Dùng transaction khi một thao tác gồm nhiều lệnh ghi liên quan.
- Tránh N+1: dùng `JOIN` hoặc một truy vấn gộp.
- Ràng buộc (`NOT NULL`, `UNIQUE`, `FOREIGN KEY`, `CHECK`) đặt ở database, không chỉ ở ứng dụng.
- Chỉ dùng tính năng PostgreSQL chạy được ở cả local và Supabase.
- Giữ số kết nối thấp; trên Supabase dùng chuỗi kết nối qua pooler.

---

## 6. An toàn thông tin

Áp dụng **ngay từ lúc viết code**, không để dồn đến trước khi phát hành. Cột "Khi nào" ở mỗi mục cho
biết phần áp dụng ngay (giao diện) và phần bắt buộc khi có backend.

### 6.0. Nguyên tắc

1. **Mọi dữ liệu từ bên ngoài là không tin cậy:** ô nhập, URL, localStorage, file nhập, API, database,
   tin nhắn giữa cửa sổ.
2. **Trình duyệt không phải ranh giới bảo mật.** Người dùng sửa được mã, bộ nhớ, request. Kiểm tra ở
   giao diện chỉ để dễ dùng; kiểm tra thật nằm ở server.
3. **Mặc định từ chối** và **quyền tối thiểu.**
4. **Danh sách cho phép** (allowlist), không dùng danh sách cấm.
5. **Lỗi thì đóng:** gặp lỗi khi kiểm tra quyền hoặc dữ liệu thì từ chối, không cho qua.
6. **Nhiều lớp bảo vệ;** không dựa vào một biện pháp duy nhất.

### 6.1. Đối chiếu OWASP Top 10:2025

| Mã | Rủi ro | Yêu cầu chính | Mục |
|---|---|---|---|
| A01 | Broken Access Control (gồm SSRF) | Kiểm tra quyền trên từng tài nguyên ở server | 6.4, 6.7 |
| A02 | Security Misconfiguration | CSP, security header, tắt thứ không dùng | 6.10 |
| A03 | Software Supply Chain Failures | Kiểm soát dependency, khóa phiên bản | 6.11 |
| A04 | Cryptographic Failures | HTTPS, thuật toán chuẩn, không tự chế | 6.5, 6.9 |
| A05 | Injection (gồm SQL injection, XSS) | Tham số hóa, escape | 6.2, 6.3 |
| A06 | Insecure Design | Phân tích rủi ro ở bước 2 của quy trình | 6.12 |
| A07 | Authentication Failures | Session an toàn, chống dò mật khẩu | 6.5 |
| A08 | Software or Data Integrity Failures | Validate dữ liệu, không tin mã và file không rõ nguồn | 6.8, 6.11 |
| A09 | Security Logging and Alerting Failures | Ghi và cảnh báo sự kiện bảo mật | 6.13 |
| A10 | Mishandling of Exceptional Conditions | Xử lý lỗi, lỗi thì đóng, không lộ chi tiết | 6.13 |

### 6.2. SQL injection và injection khác — khi có backend

- Chỉ dùng query builder hoặc tham số hóa. Không nối chuỗi, không nội suy template vào SQL thô.

```ts
// ❌ Chèn được mã SQL
db.execute(sql.raw(`select id from items where name = '${name}'`));
// ✅ Giá trị truyền dưới dạng tham số
db.select({ id: items.id }).from(items).where(eq(items.name, name));
```

- Tên cột, chiều sắp xếp không tham số hóa được: ánh xạ qua danh sách cho phép.
- Ký tự `%`, `_` trong từ khóa `LIKE` phải được escape.
- Không `eval`, `new Function`, `setTimeout` với chuỗi. Không chạy lệnh hệ thống từ input.
- Không ghép input vào header HTTP hoặc dòng log (chống header và log injection).

### 6.3. XSS — áp dụng ngay

- Hiển thị dữ liệu bằng JSX (`{value}`). Cấm `dangerouslySetInnerHTML`, `innerHTML`,
  `insertAdjacentHTML`, `document.write` với dữ liệu động. Cần nội dung định dạng thì sanitize bằng
  thư viện đáng tin cậy, sau khi được đồng ý thêm thư viện.
- Thư viện bên ngoài (lịch, mindmap): chỉ truyền văn bản, không dùng tùy chọn nhận HTML thô.
- Liên kết từ dữ liệu: chỉ cho `https:`, `http:`, `mailto:`; chặn `javascript:` và `data:`.
- `target="_blank"` kèm `rel="noopener noreferrer"`.
- Không đưa dữ liệu người dùng vào `style`, tên thẻ hoặc tên thuộc tính.
- Giữ CSP không có `unsafe-inline`, `unsafe-eval` cho script.

### 6.4. Phân quyền (chống IDOR) — khi có backend

- Mọi endpoint kiểm tra **đăng nhập** và **quyền trên đúng tài nguyên**, gồm cả đọc, sửa, xóa, xuất.
- Điều kiện quyền nằm trong truy vấn (lọc theo Space người dùng được cấp), không chỉ kiểm tra id
  tồn tại.
- Không nhận `userId`, `role`, quyền từ client; lấy từ session ở server.
- Chống gán hàng loạt (mass assignment): chỉ nhận danh sách trường cho phép, không đổ thẳng body vào
  database.
- Không có quyền và không tồn tại trả cùng một kiểu lỗi, tránh dò id.
- Chức năng quản trị kiểm tra vai trò ở server; ẩn menu không phải phân quyền.

### 6.5. Xác thực, session, mật mã — áp dụng ngay

- Không tự viết thuật toán mã hóa. Dùng thư viện đã kiểm chứng.
- Mật khẩu hash bằng Argon2id, scrypt, bcrypt hoặc PBKDF2 đủ số vòng, có salt; không MD5, SHA1,
  không lưu plaintext. Chọn sau khi đo giới hạn CPU của nền tảng.
- Token, mã ngẫu nhiên sinh bằng `crypto.getRandomValues`, không `Math.random`.
- Session trong cookie `HttpOnly`, `Secure`, `SameSite=Lax` hoặc `Strict`; **không lưu token đăng
  nhập trong localStorage.**
- Cấp session mới sau đăng nhập; có hạn, đăng xuất thu hồi được; đổi mật khẩu thu hồi session khác.
- Giới hạn tần suất đăng nhập và đặt lại mật khẩu; thông báo lỗi không cho biết tài khoản có tồn tại.
- Chuyển hướng sau đăng nhập chỉ nhận đường dẫn nội bộ: bắt đầu bằng đúng một `/`, không chứa `\`,
  và khớp route đã biết (chống open redirect).
- SSO: dùng thư viện chuẩn; Authorization Code kèm PKCE; `redirect_uri` so khớp chính xác; kiểm tra
  `state`, `nonce`, chữ ký, `iss`, `aud`, hạn token.

### 6.6. CSRF và CORS — khi có backend

- `GET` không làm thay đổi dữ liệu.
- Request thay đổi dữ liệu kiểm tra header `Origin` hoặc CSRF token, kèm cookie `SameSite`.
- CORS chỉ cho origin trong danh sách; không phản chiếu origin bất kỳ, không `*` cùng credential.

### 6.7. SSRF — khi server gọi địa chỉ ngoài

- Không gọi URL do người dùng nhập. Bắt buộc thì dùng danh sách host cho phép, chỉ `https`, không
  tự đi theo chuyển hướng, chặn địa chỉ nội bộ.

### 6.8. Dữ liệu từ URL, trình duyệt, file — áp dụng ngay

- Tham số URL kiểm tra định dạng, giới hạn độ dài và đối chiếu danh sách cho phép trước khi dùng
  (mẫu: `src/modules/projects/url.ts`).
- Tra cứu object bằng khóa từ bên ngoài phải dùng `Object.hasOwn` (chặn `__proto__`, `constructor`).
  Không gộp sâu object không tin cậy (chống prototype pollution).
- Không in lại input thô vào trang lỗi.
- **Không đặt dữ liệu nhạy cảm vào URL** (token, mật khẩu, thông tin cá nhân): URL bị lưu trong lịch
  sử và log.
- localStorage, sessionStorage: chỉ lưu lựa chọn giao diện và dữ liệu giả lập; đọc lên phải validate
  (mẫu: `domain/validate.ts`). Không lưu secret.
- `postMessage`: kiểm tra `origin` khi nhận, chỉ định origin đích khi gửi.
- **Nhập file:** giới hạn dung lượng, số dòng, định dạng; kiểm tra nội dung; không tin tên file và
  MIME do trình duyệt gửi.
- **Xuất CSV, Excel:** ô bắt đầu bằng `=`, `+`, `-`, `@`, tab hoặc xuống dòng phải được vô hiệu hóa
  (chống formula injection).
- Regex áp lên input phải tránh mẫu lặp lồng nhau (chống ReDoS).

### 6.9. Secret và dữ liệu

- Không commit `.env*`, key, token. Secret chỉ dùng phía server; biến `VITE_*` là công khai.
- Code mẫu và test dùng giá trị giả rõ ràng. Lỡ commit secret thì **thu hồi ngay**, xóa khỏi git
  chưa đủ.
- Chỉ dùng HTTPS ở production; kết nối database bật TLS.
- Tài khoản database của ứng dụng chỉ có quyền cần thiết.
- API chỉ trả trường cần dùng.
- Có cách sao lưu và đã thử phục hồi trước khi lưu dữ liệu thật. Không giả định gói miễn phí tự sao lưu.

### 6.10. Cấu hình an toàn

| Header | Giá trị | Hiện trạng |
|---|---|---|
| `Content-Security-Policy` | Chỉ tài nguyên cùng origin; script không `unsafe-inline` | Thẻ meta trong bản build (`vite.config.ts`) |
| `Content-Security-Policy: frame-ancestors 'none'` | Chống clickjacking | Đặt bằng header khi deploy |
| `X-Content-Type-Options` | `nosniff` | API đã đặt; trang tĩnh đặt khi deploy |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Thẻ meta trong `index.html` |
| `Strict-Transport-Security` | Bật khi đã chắc dùng HTTPS | Khi deploy |
| `Permissions-Policy` | Tắt camera, micro, vị trí nếu không dùng | Khi deploy |

- Thêm nguồn ngoài (CDN, font, API) phải nới CSP đúng nguồn đó và được đồng ý; không nới bằng `*`.
- Không bật chế độ debug, endpoint thử nghiệm, tài khoản mặc định ở production.

### 6.11. Chuỗi cung ứng

- Dependency mới: nêu lý do, được đồng ý; chọn gói phổ biến, còn bảo trì; kiểm tra đúng tên gói.
- Commit `package-lock.json`; build sạch dùng `npm ci`.
- Chạy `npm audit` trước khi phát hành; xử lý sớm `high`, `critical`.
- Không nạp script từ CDN lúc chạy; không chạy script tải từ nguồn không rõ.

### 6.12. Thiết kế an toàn

Ở bước 2 của quy trình, chức năng mới trả lời: Dữ liệu nào nhạy cảm? Ai được làm gì? Input đến từ
đâu? Bị lạm dụng thế nào (dò, spam, tải lớn)? Sai thì thiệt hại gì và khôi phục ra sao?

- Giới hạn tần suất cho endpoint dễ bị lạm dụng (đăng nhập, nhập file, xuất lớn).
- Giới hạn kích thước request, phân trang danh sách.

### 6.13. Lỗi, log, cảnh báo

- Người dùng chỉ thấy thông báo chung; không stack trace, SQL, đường dẫn nội bộ.
- Không `catch` rỗng; lỗi không được làm ứng dụng ở trạng thái nửa vời.
- Ghi log đăng nhập (thành công, thất bại), từ chối quyền, đổi quyền, xóa, xuất dữ liệu: thời gian,
  người dùng, hành động, đối tượng. Không ghi mật khẩu, token, dữ liệu nhạy cảm.
- Khi có production: có cách nhận biết đăng nhập sai tăng bất thường và lỗi server.

### 6.14. URL và router

- URL của module: `/<module>/<chức năng>`; chỉ route đã khai báo mới hiển thị, còn lại là trang
  không tìm thấy.
- Chặn route ở giao diện qua `canAccess` (`src/app/modules.ts`) chỉ là trải nghiệm; server vẫn kiểm
  tra quyền cho mọi dữ liệu.
- Mã của module tải về trình duyệt đều đọc được: không nhúng dữ liệu hay logic cần giữ kín.

---

## 7. Checklist trước khi bàn giao

- [ ] Không secret trong code, bundle client hoặc diff; biến môi trường mới đã báo.
- [ ] Input từ người dùng, URL, localStorage, file, API đã validate theo danh sách cho phép.
- [ ] Không HTML thô từ dữ liệu; liên kết từ dữ liệu đã kiểm tra scheme.
- [ ] Không dữ liệu nhạy cảm trong URL, localStorage, log.
- [ ] Không `catch` rỗng; thông báo lỗi không lộ chi tiết.
- [ ] Không `any`; props, state, dữ liệu có kiểu; `null`/`undefined` đã xử lý.
- [ ] Không magic number/string; tên nhất quán.
- [ ] `npm test` và `npm run build` pass; lint, format pass nếu đã cấu hình.
- [ ] Dependency mới (nếu có) đã được đồng ý.
- [ ] Đã dùng lại component và đối tượng có sẵn; component mới đã được đồng ý.
- [ ] Có SQL: không `SELECT *`, tham số hóa, migration có rollback, transaction, index.
- [ ] Có API: đăng nhập và quyền theo tài nguyên, CSRF, CORS, mass assignment, giới hạn tần suất.
- [ ] Có test cho trường hợp input xấu và không có quyền.

## 8. Kiểm tra trước khi deploy

1. `npm test`.
2. `npm run build` và chạy thử `npm run preview`; console không có lỗi vi phạm CSP.
3. `npm audit`.
4. Kiểm tra security header theo mục 6.10.
5. Đổi schema: chạy thử migration lên và xuống trên database không phải production.
6. Chạy thử bằng công cụ local của Cloudflare (cấu hình khi bắt đầu giai đoạn 3).
7. Đối chiếu giới hạn gói Free theo [CLOUD_FLARE.md](CLOUD_FLARE.md), gồm xem thời gian CPU.
