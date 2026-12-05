# Đăng nhập, đổi mật khẩu, buộc đăng nhập lại (đợt B) — kế hoạch

> **For agentic workers:** dùng `superpowers:executing-plans`, làm trong phiên, không subagent.

**Goal:** CAPTCHA, thông báo lỗi rõ, tự đổi mật khẩu, chặn và báo phiên bị thu hồi.

**Architecture:** server là chốt chặn (CAPTCHA, thu hồi phiên); giao diện đi qua `shared/auth/session.ts`.

**Spec:** [2026-12-05-dang-nhap-doi-mat-khau-design.md](../specs/2026-12-05-dang-nhap-doi-mat-khau-design.md)

## Ràng buộc chung

- Không thêm thư viện; mã server chạy được trên Node và Workers; SQL dùng tham số.
- Test database chỉ chạy trên database local `_test`. Không chạy gì lên Supabase. Không commit khi chưa được yêu cầu.
- Mật khẩu tối thiểu 8. Câu thông báo đúng nguyên văn spec mục 3.

## Review Focus

- Request song song đoán mật khẩu khi đang cần CAPTCHA: không request nào được kiểm mật khẩu nếu thiếu mã đúng.
- Một mã dùng hai lần (gửi đồng thời): chỉ một lần được chấp nhận.
- Đổi mật khẩu thành công khi còn request khác đang bay: không bật thêm hộp "User cần đăng nhập lại".
- Tải lại trang sau khi buộc đăng nhập lại: trình duyệt không hỏi "rời trang?".
- Cookie của phiên đã thu hồi: vẫn đăng nhập lại và đăng xuất được.

## Việc

### 1. Server: mật khẩu 8, thu hồi phiên
Files: `server/auth/{credentials,sessions,users,routes}.ts`, `server/db/schema.ts`, `server/migrations/0010_*`.
- `findSession(db, token): Promise<User | 'revoked' | null>`; `revokeSessions(db, userId, reason: 'password' | 'disabled')`.
- `sessions.revoked_reason text`; bảng `auth_app.captchas(id, answer_hash, ip, created_at, expires_at)`; `.down.sql`; thu quyền.
- Route: phiên bị thu hồi → 401 `{"reason":"relogin"}`; `/auth/logout` vẫn nhận.
- Test: `auth.db.test.ts`, `routes.db.test.ts`, `credentials.test.ts`.

### 2. Server: CAPTCHA và thông báo đăng nhập
Files: `server/auth/{captcha,captchaImage,attempts,users,routes}.ts`.
- `captchaSvg(answer: string, random?: () => number): string` (chỉ nét, không `<text>`); `CAPTCHA_CHARS`.
- `storeCaptcha(db, ip, answer): Promise<string>`; `newCaptcha(db, ip): Promise<{id, image}>`;
  `useCaptcha(db, id, answer): Promise<boolean>` (xóa dòng bằng chính câu kiểm).
- `captchaRequired(db, attemptId, username, ip): Promise<boolean>`.
- `verifyCredentials(db, name, password): Promise<User | 'inactive' | null>`.
- Lỗi đăng nhập: 401 `{error, code: 'credentials'|'inactive'|'captcha'|'captcha-needed', captcha:{id,image}}`.
  Thiếu mã thì không tính vào giới hạn; mã sai thì tính.
- `GET /api/auth/captcha` công khai → `{captcha}`.

### 3. Server: tự đổi mật khẩu
- `changePassword(db, userId, password)` (đổi và thu hồi mọi phiên).
- `POST /api/auth/password/check {password}` → 204, 400, 429. `POST /api/auth/password {current, password}` → 204, 400, 429.
- Cả hai tính vào bảng lần thử.

### 4. Giao diện: session
`shared/auth/session.ts`: `login(username, password, captcha?) → LoginFailure | null`, `newCaptcha()`,
`checkPassword`, `changePassword`, `verify()`, cờ `relogin`; `apiFetch` đọc `reason`.

### 5. Giao diện: `PasswordInput`, màn đăng nhập
`shared/ui/PasswordInput.tsx` (`size?` `md`|`lg`); `LoginPage.tsx`: 48px, 420px, số lượt, CAPTCHA, Đổi mã.

### 6. Giao diện: menu avatar, đổi mật khẩu, đăng nhập lại
`app/auth/{UserMenu,useLogout,ChangePasswordDialog,ReloginDialog}.tsx`; bỏ `LogoutButton.tsx`; gắn ở `App.tsx`,
kèm `verify()` khi đổi route và khi tab hiện lại. `store/data.ts`: `discard` bỏ cả hàng đợi.

### 7. Kiểm chứng, tài liệu
`npm run test:db`, `npx vitest run --maxWorkers=4`, `npm run build`, thử trình duyệt 375px và 1366px sáng, tối;
cập nhật auth spec, BRD, COMPONENTS, TRACEABILITY, CHANGE_LOGS, version stamp.
