# Kế hoạch: đăng nhập superadmin, chạy trên máy local

> **Cho người thực thi:** dùng `superpowers:executing-plans`, làm tuần tự trong phiên. Đánh dấu `- [ ]`.

**Goal:** Chỉ người đã đăng nhập mới đọc, ghi được dữ liệu MyPM; chạy đủ trên PostgreSQL local.

**Architecture:** API Hono kiểm phiên bằng middleware mặc định chặn; mật khẩu băm trong PostgreSQL bằng
`pgcrypto`; phiên lưu ở database, token nằm trong cookie. Web giữ một store phiên dùng chung ở
`src/shared/auth/`; gặp 401 thì hàng đợi ghi tạm dừng, giữ thay đổi, đăng nhập lại rồi gửi tiếp.

**Tech Stack:** như hiện có (Hono, Drizzle, postgres, zod, React, Zustand, Vitest). **Không thêm thư viện.**

**Spec:** [brd/mypm-auth-spec.md](../../../brd/mypm-auth-spec.md) (đã duyệt 2026-11-29). Kế hoạch này làm
bước 2 của mục 11. Supabase (bước 3), deploy, header bảo mật (mục 10), đo CPU **không** nằm trong kế hoạch.

## Global Constraints

- Mã mà `server/app.ts` import phải chạy được trên Node và Workers: chỉ dùng `crypto.subtle`,
  `crypto.getRandomValues`, không API của Node.
- Cookie `__Host-mypm_session`: HttpOnly, Secure, SameSite=Lax, Path=/, Max-Age 7 ngày. Token 32 byte;
  database chỉ lưu SHA-256. Hết hạn sau 24 giờ không hoạt động, tối đa 7 ngày; `last_seen_at` cập nhật
  tối đa 5 phút một lần.
- Mật khẩu: tối thiểu 12 ký tự, tối đa 72 byte UTF-8, không tự cắt, không ép ký tự đặc biệt.
  `extensions.crypt($p, extensions.gen_salt('bf', 12))`. Luôn truyền bằng tham số.
- Username 3–64 ký tự, lưu chữ thường. Thông báo sai: `Tên đăng nhập hoặc mật khẩu không đúng.`
- Chống dò: 5 lần sai (username và IP) hoặc 20 lần sai (IP) trong 15 phút thì chặn, trả 429
  `Thử quá nhiều lần. Đợi 15 phút rồi thử lại.`; xóa bản ghi cũ hơn 30 ngày.
- Mọi `/api/*` cần phiên, trừ `POST /api/auth/login`. Chưa đăng nhập: 401, thân rỗng, kể cả `/api/health`.
- `Cache-Control: private, no-store`. Request không phải GET, HEAD phải có `Origin` đúng cấu hình.
- Không log mật khẩu, token, chuỗi kết nối, câu lệnh hay tham số của lỗi database.
- Agent không đọc, không in `.env.local`. Test database chỉ chạy trên database `_test`. Không ghi Supabase.
- Repo công khai: chỉ dùng tài khoản và mật khẩu giả trong test.
- **Không commit, push** khi chủ dự án chưa yêu cầu. Làm trên nhánh `feat/auth-login` tạo từ HEAD hiện
  tại (giữ nguyên thay đổi chưa commit). Thông báo giao diện viết tiếng Việt.

## Quyết định thêm khi lập kế hoạch (duyệt cùng kế hoạch)

| Quyết định | Lý do, cái giá nếu sai |
|---|---|
| Hai thành phần mới **chỉ ở cấp ứng dụng**: `LoginPage` (ô `.field`, `Button`, nút hiện/ẩn), `LogoutButton` (`Button` + `Dialog`) ở cuối thanh module và menu trượt. Không thêm vào bộ dùng chung, chưa dựng `Field` | Mới dùng một nơi. Sau cần form khác thì dựng `Field` rồi chuyển sang |
| `create` từ chối khi đã có bất kỳ user nào | Phạm vi một tài khoản. Cần thêm user thì sửa script |
| Biến `APP_ORIGIN`, mặc định `http://localhost:5173` khi `DB_TARGET=local`; một giá trị | Mở bằng `127.0.0.1:5173` sẽ bị 403 khi đăng nhập |
| Đã đăng nhập mà database hỏng: `/api/health` trả 500 (kiểm phiên lỗi trước), không còn 503 | Không biết trạng thái chi tiết; đáy ứng dụng chỉ không hiện tên database |
| Chặn khi hơn 5 request đăng nhập song song: có thể chặn cả loạt | An toàn hơn là để lọt |

## Review Focus

1. Lỗi database lúc đăng nhập: thông báo của Drizzle chứa câu lệnh và tham số, nên mật khẩu không được
   xuất hiện trong log (Task 2).
2. Mật khẩu dài hơn 72 byte có 72 byte đầu đúng phải bị từ chối (Task 3).
3. Gửi nhiều lần thử song song không vượt được ngưỡng (Task 4).
4. Hết phiên lúc đang gửi, rồi có thêm thay đổi: gửi lại đúng thứ tự, giá trị mới thắng (Task 6).
5. `?next=//trang-khac`, `/\trang-khac`, địa chỉ đầy đủ không đưa người dùng ra ngoài (Task 7).

---

### Task 1: Schema và migration

**Files:**
- Modify: `server/db/schema.ts`, `server/db/schema.db.test.ts`
- Create: `server/migrations/0002_auth.sql`, `0002_auth.down.sql` (cùng `meta/` do drizzle sinh)

**Interfaces — Produces:** export `authApp = pgSchema('auth_app')`, `users`, `sessions`, `loginAttempts`.

| Bảng | Cột |
|---|---|
| `users` | `id` uuid khóa chính `defaultRandom()`; `username` text duy nhất; `passwordHash`; `role` text mặc định `superadmin`; `isActive` bool mặc định true; `createdAt`, `updatedAt` timestamptz |
| `sessions` | `tokenHash` text khóa chính; `userId` uuid tham chiếu `users` `on delete cascade`; `createdAt`, `lastSeenAt`, `expiresAt` timestamptz; index `(user_id)` |
| `login_attempts` | `id` bigint identity; `username`, `ip` text; `success` bool mặc định false; `attemptedAt` timestamptz mặc định now; index `(username, ip, attempted_at)`, `(ip, attempted_at)` |

Ràng buộc `username`: `char_length` 3–64 và `username = lower(username)`. `role` không có check.

- [x] Sửa test migration trước: `beforeAll` thêm `drop schema if exists auth_app cascade`; thêm:

```ts
expect(await rollbackLast(sql)).toBe('0002_auth'); // đứng đầu chuỗi hoàn lại
// sau bước đó:
expect((await sql`select to_regnamespace('auth_app') is null as gone`)[0].gone).toBe(true);
// sau runMigrations lại:
const [r] = await sql`select extensions.crypt('x', extensions.gen_salt('bf', 4)) as h`;
expect(r.h).toMatch(/^\$2a\$04\$/);
```

- [x] `npm run test:db` → FAIL: `rollbackLast` trả `0001_retired_codes`.
- [x] Thêm schema, chạy `npm run db:generate -- --name auth`. Thêm **đầu** file SQL, mỗi câu kết thúc bằng
  `--> statement-breakpoint`: `CREATE SCHEMA IF NOT EXISTS extensions;` và
  `CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;`.
  File down: `drop schema if exists auth_app cascade;` (giữ `extensions` và `pgcrypto` vì có thể dùng chung).
- [x] `npm run test:db` → PASS. Nếu PostgreSQL local không có `pgcrypto` hoặc từ chối quyền: **dừng, báo
  chủ dự án**.

### Task 2: Hàm thuần và log an toàn

**Files:**
- Create: `server/auth/credentials.ts`, `server/auth/token.ts`, `server/auth/ip.ts`, `server/log.ts`, mỗi
  file một `.test.ts` (`// @vitest-environment node`)
- Modify: `server/app.ts` (bỏ `logError` cũ), `server/db/cli.ts`

**Interfaces — Produces:**
```ts
normalizeUsername(raw: string): string | null      // trim, chữ thường; null nếu ngoài 3–64 ký tự hoặc có NUL
passwordProblem(password: string): string | null   // lý do bằng tiếng Việt; đếm ký tự theo code point
fitsBcrypt(password: string): boolean              // ≤72 byte UTF-8 và không có NUL
newToken(): string                                 // 32 byte, base64url, 43 ký tự
isToken(value: unknown): value is string
hashToken(token: string): Promise<string>          // SHA-256 dạng hex
ipKey(raw: string): string                         // IPv4, 'local' giữ nguyên; IPv6 → 4 nhóm đầu + '::/64'; IPv4-mapped → IPv4
errorText(error: unknown): string                  // dùng cho mọi log
logError(where: string, error: unknown): void
```

- [x] Viết test, gồm:

```ts
expect(passwordProblem('a'.repeat(11))).not.toBeNull();
expect(passwordProblem('a'.repeat(12))).toBeNull();
expect(passwordProblem('a'.repeat(72))).toBeNull();
expect(passwordProblem('a'.repeat(73))).not.toBeNull();
expect(passwordProblem('ư'.repeat(37))).not.toBeNull();          // 74 byte
expect(normalizeUsername('  Admin ')).toBe('admin');
expect(await hashToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
expect(new Set(Array.from({ length: 100 }, newToken)).size).toBe(100);
expect(ipKey('2001:db8:1:2:3:4:5:6')).toBe(ipKey('2001:0db8:0001:0002::9'));
expect(ipKey('2001:db8:1:3::1')).not.toBe(ipKey('2001:db8:1:2::1'));
expect(ipKey('::ffff:192.0.2.5')).toBe('192.0.2.5');
// Lỗi kiểu DrizzleQueryError: có query, params, message chứa tham số.
const error = Object.assign(new Error('Failed query: select 1\nparams: mat-khau-bi-mat'), {
  query: 'select 1', params: ['mat-khau-bi-mat'], cause: { code: '22021', message: 'mat-khau-bi-mat' },
});
expect(errorText(error)).not.toContain('mat-khau-bi-mat');
expect(errorText(error)).toContain('22021');
```

- [x] `npx vitest run server` → FAIL (chưa có file).
- [x] Viết mã. `errorText`: lỗi có `query`, có `cause.code`, hoặc `name` là `PostgresError` thì chỉ trả mã và tên lỗi; lỗi khác trả tên
  và message đã che chuỗi kết nối. `app.ts` và `cli.ts` dùng `errorText`, `logError`.
- [x] `npx vitest run server` → PASS, gồm test "log không có mật khẩu" đang có.

### Task 3: User, phiên, lần thử trong database

**Files:**
- Create: `server/auth/users.ts`, `server/auth/sessions.ts`, `server/auth/attempts.ts`,
  `server/auth/auth.db.test.ts`

**Interfaces — Consumes:** Task 1, 2. **Produces:**
```ts
interface User { id: string; username: string; role: string }
createUser(db, username: string, password: string): Promise<void>      // ném RuleError
resetPassword(db, username: string, password: string): Promise<void>   // đổi hash, xóa mọi phiên; ném RuleError
verifyCredentials(db, username: string | null, password: string): Promise<User | null>
createSession(db, userId: string): Promise<string>                    // trả token
findSession(db, token: string): Promise<User | null>                  // một câu lệnh
deleteSession(db, token: string): Promise<void>
purgeExpiredSessions(db): Promise<void>
recordAttempt(db, username: string, ip: string): Promise<number>      // commit riêng, success=false
isBlocked(db, id: number, username: string, ip: string): Promise<boolean>
discardAttempt(db, id: number): Promise<void>
markSuccess(db, id: number, username: string, ip: string): Promise<void>
purgeOldAttempts(db): Promise<void>
```

`verifyCredentials` luôn gọi `crypt` đúng một lần (CTE `materialized`; user không tồn tại dùng hằng
`DUMMY_HASH` dạng `$2a$12$` + 53 ký tự). Mật khẩu không `fitsBcrypt` thì gọi `crypt` với chuỗi rỗng và
hash giả, trả `null`.

`isBlocked` đếm các dòng **khác** dòng `id`, `success=false`. Với (username, IP, ngưỡng 5) và (IP, ngưỡng
20): lấy N dòng mới nhất; chặn khi đủ N, mới nhất trừ cũ nhất ≤ 15 phút, và mới nhất cách hiện tại < 15 phút.

- [x] Viết test (xóa ba bảng `auth_app` ở `beforeEach`; mật khẩu giả `mat-khau-thu-nghiem-1`):

| Test | Kỳ vọng |
|---|---|
| tạo rồi xác minh | đúng → `User`; sai mật khẩu, sai username, `null` → `null` |
| hash trong database | bắt đầu `$2a$12$`, không chứa mật khẩu |
| tạo khi đã có user; mật khẩu 11 ký tự | `RuleError` |
| mật khẩu 72 byte, đăng nhập bằng chuỗi đó thêm 1 ký tự | `null` |
| `is_active=false` | xác minh `null`, `findSession` `null` |
| phiên | token tìm được; database không chứa token gốc |
| `last_seen_at` lùi 25 giờ; `expires_at` đã qua | `null`; `purgeExpiredSessions` xóa dòng |
| `last_seen_at` lùi 6 phút / 4 phút | được cập nhật / giữ nguyên |
| reset mật khẩu | phiên cũ `null`, mật khẩu cũ sai, mới đúng |
| 4 lần sai / 5 lần sai | không chặn / chặn (đếm không gồm dòng hiện tại) |
| 5 lần sai, mới nhất lùi 16 phút | không chặn |
| 5 lần sai rải quá 15 phút | không chặn |
| 20 lần sai cùng IP, username khác nhau | chặn; IP khác không chặn |
| `markSuccess` | xóa lần sai của username và IP đó, giữ của username khác |
| `purgeOldAttempts` | xóa dòng 31 ngày, giữ 29 ngày |

- [x] `npm run test:db` → FAIL (chưa có module). Viết mã. → PASS.

### Task 4: API đăng nhập và bảo vệ mọi route

**Files:**
- Create: `server/auth/routes.ts`, `server/test/session.ts`, `server/auth/routes.db.test.ts`
- Modify: `server/app.ts`, `server/config.ts`, `server/node.ts`, `.env.example`, `server/config.test.ts`,
  `server/app.test.ts`, `server/write/schema.test.ts`, `server/read/items.db.test.ts`,
  `server/write/{apply,create}.db.test.ts`

**Interfaces — Produces:**
```ts
// app.ts
interface AppDeps { target; withDb; origin: string; clientIp: (request: Request) => string }
// config.ts: Config thêm appOrigin: string (phải bằng new URL(v).origin; supabase thì bắt buộc)
// routes.ts
export const SESSION_COOKIE = '__Host-mypm_session';
requireUser(deps): MiddlewareHandler   // đặt c.set('user', user)
authRoutes(deps): Hono                 // /login, /logout, /me
// test/session.ts
export const TEST_ORIGIN = 'http://localhost:5173';
export const TEST_USER = { username: 'thu-nghiem', password: 'mat-khau-thu-nghiem-1' };
signedIn(db): Promise<{ cookie: string; origin: string }>   // tạo user nếu chưa có, tạo phiên
```

Thứ tự middleware: header (`private, no-store`, `nosniff`) → kiểm `Origin` (403) → `requireUser`.
Đăng nhập: `sameOriginJson`, thân tối đa 4096 byte, zod `{username, password}` chuỗi 1–200; sau đó
`recordAttempt` (username cắt 64) → `isBlocked` (thì `discardAttempt`, 429) → `purgeOldAttempts`,
`purgeExpiredSessions` → `verifyCredentials` (sai: 401 kèm thông báo) → `markSuccess` → `createSession` →
cookie, 200 `{user}`. Đăng xuất: xóa phiên, xóa cookie, 204. `me`: 200 `{user}`.
Cookie không `isToken` thì trả 401 mà không truy vấn. `node.ts`: `clientIp: () => 'local'`; Workers sau này
đọc `CF-Connecting-IP`. Trong route: `ipKey(deps.clientIp(c.req.raw))`.

- [x] Viết test không cần database (`app.test.ts`), `withDb` là `vi.fn` luôn lỗi:

| Request | Kỳ vọng |
|---|---|
| `GET /api/health`, `/api/items`, `/api/khong-co`, `/api` không cookie | 401, thân `''`, `withDb` không được gọi |
| cookie sai dạng | 401, `withDb` không được gọi |
| cookie đúng dạng, database hỏng, `/api/health` | 500, log không có `bi-mat` |
| `POST /api/changes` thiếu `Origin` hoặc `Origin` khác | 403 |
| `POST /api/auth/login` thiếu trường; thân 5000 byte | 400; 413 |

- [x] Sửa test cũ: `createApp` nhận `origin`, `clientIp`; request gửi header từ `signedIn`; `no-store` →
  `private, no-store`; `schema.test.ts` dùng `withDb` giả trả một user cho truy vấn phiên, ném lỗi ở lần
  gọi sau (để vẫn chứng minh lỗi đầu vào bị chặn trước khi ghi).
- [x] Viết `routes.db.test.ts`:

| Test | Kỳ vọng |
|---|---|
| đăng nhập đúng | 200; `set-cookie` khớp `__Host-mypm_session=…; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Lax` (không phụ thuộc thứ tự) |
| sai mật khẩu và sai username | cùng 401, cùng thân |
| `me` sau đăng nhập | `{user: {id, username, role}}`, đúng ba trường |
| đăng xuất | 204; cookie cũ gọi `me` → 401 |
| đăng nhập hai lần | hai token khác nhau |
| lần thứ 6 sau 5 lần sai, mật khẩu đúng | 429; không tạo phiên; số dòng lần thử vẫn là 5 |
| 10 request sai gửi song song, 2 kết nối | số 401 ≤ 5, còn lại 429 |
| `is_active=false` sau khi đăng nhập | `/api/items` 401 |

- [x] `npm test` và `npm run test:db` → FAIL. Viết mã. → PASS. `npx tsc -p server/tsconfig.json` → không lỗi.

### Task 5: Script quản trị user

**Files:**
- Create: `scripts/user.ts`, `scripts/prompt.ts`, `scripts/prompt.test.ts`
- Modify: `package.json` (`"user": "node --env-file=.env.local --import ./scripts/ts-resolve.mjs scripts/user.ts"`),
  `server/tsconfig.json` (include thêm `../scripts/**/*.ts`)

**Interfaces — Produces:**
```ts
typed(value: string, chunk: string): { value: string; done: 'enter' | 'cancel' | null }
askHidden(question: string): Promise<string>   // setRawMode, không in ký tự; không phải TTY thì lỗi
```

- [x] Test `typed`: thêm chữ (gồm tiếng Việt); `\x7f` và `\b` xóa một code point; `\r`, `\n` → `enter`, bỏ
  phần sau; `\x03` → `cancel`; chuỗi phím mũi tên `\x1b[D` bị bỏ qua. `npx vitest run scripts` → FAIL.
- [x] Viết mã → PASS. `user.ts create|reset-password`: `loadConfig`, `assertLocalTarget`, hỏi username
  (hiện), mật khẩu hai lần (ẩn), khác nhau thì dừng; lỗi `RuleError` in message, lỗi khác in `errorText`.
  Không nhận mật khẩu qua tham số dòng lệnh hay biến môi trường.
- [x] `npm run user` không tham số → in cách dùng, mã thoát 1. Chạy `create` thật là việc của chủ dự án.

### Task 6: Store phiên và giữ thay đổi khi hết phiên

**Files:**
- Create: `src/shared/auth/session.ts`, `src/shared/auth/session.test.ts`, `src/shared/auth/logout.ts`
- Modify: `src/modules/projects/sync/{queue,api,SaveStatus}.ts(x)`, `store/{data,lifecycle,drafts}.ts`,
  `src/test/api.ts`, `sync/queue.test.ts`, `store/sync.test.ts`

**Interfaces — Produces:**
```ts
// shared/auth/session.ts
class Unauthorized extends Error {}
apiFetch(url: string, init?: RequestInit): Promise<Response>   // 401 → expire() rồi ném Unauthorized
interface SessionState {
  status: 'unknown' | 'in' | 'out' | 'unreachable';
  user: { id: string; username: string; role: string } | null;
  check(): Promise<void>;
  login(username: string, password: string): Promise<string | null>;  // null khi thành công, không thì thông báo
  logout(): Promise<boolean>;                                          // false khi không gọi được API
  expire(): void;                                                       // chỉ đổi 'in' → 'out'
}
useSession   // zustand, không lưu xuống trình duyệt
// shared/auth/logout.ts
interface LogoutGuard { flush(): Promise<boolean>; hasUnsaved(): boolean; discard(): void }
registerLogoutGuard(guard: LogoutGuard): () => void
logoutGuard: LogoutGuard     // gộp mọi guard đã đăng ký
// queue.ts
QueueDeps.shouldPause?: (error: unknown) => boolean
QueueStatus.state thêm 'paused'
queue.resume(): void
// lifecycle.ts
registerUnsaved(check: () => boolean, discard: () => void)
hasUnsaved(): boolean; discardUnsaved(): void
```

Khi tạm dừng: gói lỗi trở lại hàng, đứng trước thay đổi mới; cùng khóa `patch` thì gộp trường, giá trị mới
thắng. Không đặt hẹn giờ, không gọi `onFailed`. Lời hứa của `push` giữ chờ tới khi gửi được; lời hứa của
`flush` (đang chờ và gọi trong lúc dừng) trả `false`, nên tạo mục báo lỗi và giữ bản nháp.

- [x] Test hàng đợi (đồng hồ giả):

```ts
// send ném lỗi tạm dừng ở lần 1; trong lúc đó push thêm
// patch cùng mục {name:'mới', urgent:true} sau {name:'cũ', status:'done'}
expect(queue.status()).toMatchObject({ state: 'paused', count: 1 });
await vi.advanceTimersByTimeAsync(60000);
expect(send).toHaveBeenCalledTimes(1);
await expect(flushed).resolves.toBe(false);
queue.resume();
await vi.advanceTimersByTimeAsync(0);
expect(send.mock.calls[1][0]).toEqual([{ op: 'patch', id: 'a', fields: { name: 'mới', status: 'done', urgent: true } }]);
await expect(pushed).resolves.toBe(true);
expect(onFailed).not.toHaveBeenCalled();
```
  Thêm: gói chuyển cha vẫn đứng đầu sau `resume`; `clear` bỏ trạng thái dừng; lỗi khác vẫn xử lý như cũ.

- [x] Test store (API giả có cờ `expired`): 401 khi ghi → `useSession.status === 'out'`, màn hình giữ giá trị
  mới, bản nháp còn; đặt `status: 'in'` → gửi lại, `state` `saved`. 401 khi `create` → kết quả `ok: false`,
  không thêm mục. `session.test.ts`: `login` 200/401/429/mất mạng; `check` 200/401/mất mạng.
- [x] `npm test` → FAIL. Viết mã: `api.ts` dùng `apiFetch` cho mọi lời gọi (`fetchTarget` vẫn trả `null` khi
  lỗi); `data.ts` truyền `shouldPause`, đăng ký `useSession.subscribe` gọi `queue.resume()` khi chuyển sang
  `in`, đăng ký `LogoutGuard` (flush gồm `commitPending`); `SaveStatus` thêm `N thay đổi chờ đăng nhập`;
  `resetStore` đặt phiên `in`. → PASS.

### Task 7: Màn hình đăng nhập, cổng vào, đăng xuất

**Files:**
- Create: `src/app/auth/{next.ts,AuthGate.tsx,LoginPage.tsx,LogoutButton.tsx}`, `next.test.ts`, `Auth.test.tsx`
- Modify: `src/app/App.tsx`, `src/test/api.ts`

**Interfaces — Consumes:** Task 6. **Produces:** `safeNext(raw: string | null, moduleIds: string[]): string`
(chỉ nhận chuỗi bắt đầu đúng một `/`, không có `\` hay ký tự điều khiển, đoạn đầu là module đã biết; còn
lại trả `/`).

Hành vi: `AuthGate` gọi `check()` khi `unknown`; đang kiểm tra → `EmptyState` tải; `unreachable` → lỗi kèm
`Thử lại`; `out` → chuyển `/login?next=<đường dẫn và tham số>` bằng router; `in` mà ở `/login` → `safeNext`.
Trang đăng nhập không có thanh module; đáy giữ số build và trạng thái lưu, **không** có `DbTarget`.
`LoginPage`: nhãn `Tên đăng nhập` (`autocomplete="username"`), `Mật khẩu` (`current-password`), nút
`Hiện mật khẩu` / `Ẩn mật khẩu`, nút `Đăng nhập` (`primary`, `loading`), lỗi `role="alert"`; lỗi thì giữ
username. `LogoutButton` (icon `LogOut`, nhãn `Đăng xuất`): `flush` trả false → hộp thoại `Chưa lưu được
thay đổi`, không đăng xuất; `hasUnsaved` → hộp thoại `Ở lại` / `Đăng xuất` (`danger`); đăng xuất thì
`discard`, `logout()`, `window.location.assign('/login')`; `logout()` false → báo lỗi, ở lại.

- [x] Test `safeNext`: nhận `/projects/list?scope=s1`; trả `/` với `null`, `''`, `//x.test`, `/\x.test`,
  `https://x.test`, `javascript:alert(1)`, `/login`, `/khong-co`, chuỗi có `\n`.
- [x] Test giao diện (render `App`, API giả): chưa đăng nhập vào `/projects/list` thấy form, không gọi
  `/api/items`, `/api/health`; sai mật khẩu hiện thông báo; đúng thì về đúng URL; nút hiện/ẩn đổi `type`;
  đang mở bảng chi tiết có chữ đã gõ rồi 401 → đăng nhập lại thấy chữ còn và thay đổi được gửi; đăng xuất khi
  có bản nháp hỏi trước; API tắt hiện `Thử lại`.
- [x] `npm test` → FAIL. Viết mã → PASS.

### Task 8: Tài liệu và kiểm chứng

- [x] Cập nhật: `README.md`, `docs/DATABASE_LOCAL.md` (`db:migrate`, `npm run user -- create`,
  `reset-password`, `APP_ORIGIN`), `docs/DATA_WRITE_POLICY.md` (tạm dừng khi 401), `UI-DESIGN.md`,
  `brd/BRD_myPM.md`, `CODING_STANDARD_AI.md` (cột hiện trạng nếu đổi), `TRACEABILITY.md`, `CHANGE_LOGS.md`.
- [x] `npm run version:stamp`; `npm test`; `npm run test:db`; `npm run build` → tất cả exit 0.
- [x] Tìm trong `dist/`: không có `DATABASE_URL`, `postgres://`, mật khẩu thử.
- [x] Trình duyệt trên database `_test` (API 8788, web 5174, `APP_ORIGIN=http://localhost:5174`, script tạm
  ngoài repo, tạo `TEST_USER`): đăng nhập, cookie được nhận trên `http://localhost`, tải lại vẫn đăng nhập,
  xóa phiên trong database rồi sửa → đăng nhập lại và thay đổi được lưu, đăng xuất, 375px, chế độ tối.
  **Cookie không được nhận thì dừng, báo chủ dự án**; không tự bỏ `Secure` hay `__Host-`.
- [x] Rà diff theo `AGENTS.md` mục 8. Báo chủ dự án chạy `npm run db:migrate`, `npm run user -- create`, kèm
  đánh giá giới hạn Cloudflare (số truy vấn mỗi request; CPU chưa đo).
