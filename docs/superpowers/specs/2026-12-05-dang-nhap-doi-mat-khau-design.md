# Đăng nhập, đổi mật khẩu, buộc đăng nhập lại (đợt B) — thiết kế

Trạng thái: **đã duyệt** (2026-12-05). REQ-20261205-03, -05. Dấu **(AI)** là điểm AI tự quyết, chủ dự án đổi được.
Thay một phần [đặc tả đăng nhập](../../../brd/mypm-auth-spec.md): có CAPTCHA, mật khẩu tối thiểu 8.

## 1. Mục đích và phạm vi

Màn đăng nhập dễ dùng và báo lỗi rõ; user tự đổi được mật khẩu; tài khoản bị khóa hoặc đổi mật khẩu thì phiên cũ
bị chặn và người dùng được báo.

**Không làm:** quên mật khẩu, MFA, tự đăng ký, quản lý user (đợt C).

## 2. Phương án

| Điểm | Chọn | Đã loại |
|---|---|---|
| CAPTCHA | Ảnh chữ tự vẽ, đáp án lưu trong database (chủ dự án) | Turnstile (dịch vụ ngoài, nới CSP); phép tính (bot giải ngay) |
| Biết phiên bị thu hồi | Giữ dòng phiên, đánh dấu lý do | Xóa phiên như hiện nay: không phân biệt được với hết phiên |
| Thay đổi chưa lưu khi bị thu hồi | Bỏ (chủ dự án) | Giữ để gửi lại |
| Độ dài mật khẩu | Tối thiểu **8** ở mọi nơi, kể cả script quản trị (chủ dự án) | 12 |

## 3. Màn đăng nhập

- Ô nhập cao 48px, chữ 16px; khung rộng 420px **(AI)**.
- Nút con mắt nằm **trong** ô mật khẩu.
- Thông báo lỗi, đúng nguyên văn, đặt trong form:

| Trường hợp | Nội dung |
|---|---|
| Sai username hoặc mật khẩu | `Sai username hoặc password, hãy thử lại.` |
| Đúng mật khẩu nhưng tài khoản bị khóa | `User cần active trước khi sử dụng, thông báo admin để thực hiện.` |
| Sai mã CAPTCHA **(AI)** | `Mã xác nhận không đúng, hãy thử lại.` |
| Quá số lần thử | Giữ câu hiện tại |

- Thông báo "cần active" **chỉ hiện khi mật khẩu đúng**, để người lạ không dò được tài khoản nào tồn tại **(AI)**.
- Cùng một thông báo lặp liên tiếp thì thêm số lượt: `Sai username hoặc password, hãy thử lại. (2)`. Đổi sang thông
  báo khác hoặc tải lại trang thì đếm lại.

### CAPTCHA

- Hiện sau lần sai đầu tiên. **Server bắt buộc** chứ không chỉ giao diện: cùng username và IP đã sai ít nhất 1 lần
  trong 15 phút, hoặc IP đã sai ít nhất 3 lần **(AI)**, thì request không kèm mã đúng bị từ chối trước khi kiểm mật khẩu.
- Bổ sung sau review (chủ dự án duyệt 2026-12-05): username đã sai ít nhất 5 lần trong 15 phút, tính mọi IP, cũng đòi mã,
  để dò từ nhiều địa chỉ không né được. Không khóa tài khoản.
- 5 ký tự chữ hoa và số, bỏ ký tự dễ nhầm; vẽ bằng nét SVG (không dùng chữ SVG) có xô lệch và nét nhiễu; không phân
  biệt hoa thường; dùng một lần; hết hạn sau 5 phút; database chỉ lưu bản băm **(AI)**.
- Có nút **Đổi mã**. Mỗi IP giữ tối đa 20 mã còn hạn **(AI)**.
- Nhập sai mã vẫn tính vào giới hạn 5 lần sai **(AI)**.
- Hạn chế đã biết: chỉ chặn bot đơn giản; người dùng trình đọc màn hình không đọc được ảnh.

## 4. Menu avatar và đổi mật khẩu

- Đáy cột module: nút tròn chữ cái đầu username, thay nút đăng xuất. Bấm mở bảng nhỏ: username, **Đổi mật khẩu**,
  **Đăng xuất**. Điện thoại: cùng hai mục trong menu trượt.
- Hộp thoại 2 bước: (1) mật khẩu hiện tại; (2) mật khẩu mới hai lần. Mọi ô có con mắt bên trong.
- Server kiểm mật khẩu hiện tại ở bước 1 và **kiểm lại** khi đổi; cả hai tính vào giới hạn chống dò **(AI)**.
  Mật khẩu mới phải khác mật khẩu cũ **(AI)**.
- Trước khi đổi, gửi hết thay đổi đang chờ lưu **(AI)**.
- Thành công: hộp thoại không đóng được, nội dung `Đổi mật khẩu thành công`, một nút **Đăng nhập lại** (đăng xuất rồi
  về trang đăng nhập). Mọi phiên của user bị thu hồi.

## 5. Buộc đăng nhập lại

- Phiên bị thu hồi vì đổi mật khẩu, cấp lại mật khẩu hoặc khóa tài khoản: API trả 401 kèm `{"reason":"relogin"}`.
  Chỉ người giữ token của phiên đó nhận được. Hết phiên thường và chưa đăng nhập vẫn 401 rỗng.
- Giao diện hiện hộp thoại không đóng được: `User cần đăng nhập lại`, một nút **Đăng nhập lại**; nói thêm rằng thay
  đổi chưa lưu sẽ bị bỏ. Bấm thì bỏ dữ liệu trên trang, đăng xuất, về trang đăng nhập.
- Phát hiện khi: bất kỳ lời gọi API nào, **đổi route**, và khi tab hiện lại **(AI)**.
- Hết phiên thông thường: giữ như hiện nay (đăng nhập lại rồi gửi tiếp thay đổi).
- Tài khoản bị xóa: phiên mất theo, xử lý như hết phiên **(AI)**.

## 6. Component mới (duyệt thiết kế là đồng ý dựng)

| Component | Vị trí | Thuộc tính | Vì sao cần |
|---|---|---|---|
| `PasswordInput` | `shared/ui/` | thuộc tính của `<input>`, `size?` `md`/`lg` | Dùng ở đăng nhập, đổi mật khẩu, cấp lại mật khẩu |
| `UserMenu` | `app/auth/` | `layout` `rail`/`list` | Thay `LogoutButton`; dùng Radix Popover đã có |

Không thêm thư viện.

## 7. Contract, dữ liệu, an toàn

- Migration: `auth_app.sessions` thêm `revoked_reason`; bảng `auth_app.captchas`; thu quyền `anon`, `authenticated`
  trên bảng mới. Có file `.down.sql`. **Chạy `db:migrate` trên Supabase trước khi push.**
- API: `POST /api/auth/login` nhận thêm `captchaId`, `captcha`, trả `code` và ảnh mã khi cần;
  `GET /api/auth/captcha` (công khai, giới hạn theo IP); `POST /api/auth/password/check`, `POST /api/auth/password`;
  `/logout` xóa được cả phiên đã thu hồi.
- Mật khẩu và đáp án không ghi log. Request ghi vẫn kiểm `Origin`.
- Cloudflare: băm mật khẩu trong PostgreSQL như cũ; vẽ SVG vài KB, không đáng kể so với 10 ms CPU (đo sau khi
  deploy); mỗi request thêm không quá 5 truy vấn; đổi route thêm một request `GET /api/auth/me`.

## 8. Kiểm thử

Viết test trước. Test database trên database local `_test`: CAPTCHA bắt buộc, dùng một lần, hết hạn; thu hồi phiên
có lý do; đổi mật khẩu; chống dò. Test giao diện: các thông báo và số lượt, con mắt, hai bước đổi mật khẩu, hộp
thoại đăng nhập lại. Thử trình duyệt ở 375px và 1366px, sáng và tối.
