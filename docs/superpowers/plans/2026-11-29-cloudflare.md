# Kế hoạch: chạy MyPM trên Cloudflare Workers

**Spec:** [thiết kế](../specs/2026-11-29-cloudflare-design.md) (đã duyệt; bỏ phần đo theo yêu cầu chủ dự án).
Dùng `superpowers:executing-plans`, TDD. Chủ dự án yêu cầu làm ngay sau khi viết kế hoạch.

## Global Constraints

- Hai chế độ trên máy (`npm run dev` với local hoặc Supabase) giữ nguyên.
- Mã Workers không import `connect.ts`, `migrate.ts`; không thêm thư viện; chỉ Workers và Hyperdrive.
- Agent không chạy `deploy`, `wrangler login`, `cert upload`, `hyperdrive create`, `secret put`; không đọc, in
  `.env.local`; `dev:worker` chỉ nối database local.
- Repo công khai: không commit `wrangler.jsonc`, địa chỉ web, ID Hyperdrive.
- Không commit khi chưa được yêu cầu.

## Review Focus

1. `wrangler dev` tự nạp `.env.local` vào Worker: phải tắt (`CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV=false`).
2. `dev:worker` không bao giờ nối database ngoài máy, dù `DB_TARGET=supabase`.
3. Thiếu `APP_ORIGIN` hay binding thì từ chối mọi request, không chạy với giá trị đoán.
4. Kết nối được đóng sau mỗi request, kể cả khi lỗi; request chưa đăng nhập không mở kết nối.
5. `deploy` dừng khi cấu hình còn giá trị mẫu.

## Task 1: Header bảo mật

**Files:** `server/headers.ts` (+test), `vite.config.ts`.

```ts
CONTENT_SECURITY_POLICY: string                  // dùng cho thẻ meta lúc build
SECURITY_HEADERS: Record<string, string>         // theo thiết kế mục 7, CSP thêm frame-ancestors 'none'
headersFile(): string                            // nội dung `_headers`, áp cho /*
```
Plugin Vite: build sinh `dist/_headers`.

## Task 2: Điểm vào Workers

**Files:** `server/worker.ts` (+test), `server/config.ts` (export `readOrigin`).

```ts
interface Env { HYPERDRIVE?: { connectionString: string }; APP_ORIGIN?: string; DB_TARGET?: string }
clientIp(request: Request): string               // CF-Connecting-IP, thiếu thì 'unknown'
export default { fetch(request, env, ctx): Promise<Response> }
```
Kết nối mở khi cần, `max_pipeline: 1`, đóng bằng `ctx.waitUntil`. `DB_TARGET` chỉ để hiển thị: `local` hoặc
`supabase` (mặc định). Mọi phản hồi API kèm `SECURITY_HEADERS`. Cấu hình sai: 500, log tên biến.

## Task 3: Cấu hình và lệnh

**Files:** `wrangler.example.jsonc`, `scripts/{cloudflare,cf-config,deploy,worker-dev}.ts`,
`scripts/cloudflare.test.ts`, `package.json`, `.gitignore`.

```ts
PLACEHOLDER_ID: string
withHyperdriveId(example: string, id: string): string       // id gồm 32 ký tự hex
deployProblem(config: string | null): string | null
workerDevEnv(env): Record<string, string | undefined>        // ném lỗi nếu database không ở máy này
```
| Lệnh | Làm gì |
|---|---|
| `npm run dev:worker` | build, `wrangler dev` cổng 8790 với cấu hình mẫu và database local |
| `npm run cf:config -- <id>` | tạo `wrangler.jsonc` từ file mẫu |
| `npm run deploy` | kiểm cấu hình, build, `wrangler deploy` |

## Task 4: Kiểm chứng và tài liệu

- [x] `wrangler deploy --dry-run` với cấu hình mẫu: đóng gói được, ghi kích thước.
- [x] `wrangler dev` với database `_test`: 401 rỗng khi chưa đăng nhập; header ở trang và API; đường dẫn
  `/projects/list` trả trang; đăng nhập, đọc, ghi, nhiều request song song; thử trên trình duyệt.
- [x] `docs/DEPLOY_CLOUDFLARE.md`, README, AGENTS, `TRACEABILITY.md`, `CHANGE_LOGS.md`; `version:stamp`;
  `npm test`, `npm run test:db`, `npm run build`.
