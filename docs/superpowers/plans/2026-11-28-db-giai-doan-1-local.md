# Kế hoạch giai đoạn 1 — PostgreSQL local, API và đồng bộ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ứng dụng đọc, ghi dữ liệu dự án vào PostgreSQL local qua API, theo chính sách ghi đã chốt.

**Architecture:** API Hono (`server/app.ts`) chạy trên Node ở máy local. Giao diện giữ store và quy tắc `domain/` hiện có; một lớp `sync/` so dữ liệu trước và sau mỗi thao tác để sinh gói thay đổi, xếp hàng và gửi. Xung đột: lưu sau thì thắng.

**Tech Stack:** Hono, `@hono/node-server`, Drizzle (`drizzle-orm`, `drizzle-kit`), `postgres`, `zod`, Vitest. PostgreSQL 18.6.

**Spec:** [2026-11-28-database-api-design.md](../specs/2026-11-28-database-api-design.md) — mục 5, 6, 7, 9. Đọc cùng [CLOUD_FLARE.md](../../../CLOUD_FLARE.md).

## Global Constraints

- Nhánh hiện tại; **không commit, push** khi chưa được yêu cầu. TDD.
- Thư viện mới chỉ gồm: `drizzle-orm`, `drizzle-kit`, `zod`, `@hono/node-server`.
- Agent **không đọc, không in** `.env.local`; chương trình tự nạp khi chạy.
- Không biến nào có tiền tố `VITE_`. `DB_TARGET` thiếu hoặc sai thì dừng.
- Giai đoạn này **không ghi gì lên Supabase**: migration, seed, test từ chối đích không phải máy local.
- Test DB chỉ chạy trên database tên kết thúc `_test`, host `127.0.0.1` hoặc `localhost`.
- `server/app.ts` và mọi thứ nó import không dùng API riêng của Node (để chạy được trên Workers).
- Thời gian: tự lưu sau `5000` ms không thao tác, tối đa `30000` ms. Gói tối đa `500` thay đổi.
- Chữ nguyên văn thanh trạng thái: `Đã lưu`, `N thay đổi chờ lưu (còn X giây)`, `Đang lưu…`, `Chưa lưu được`, `DB: local`.
- Truy vấn không `SELECT *`, luôn tham số hóa; migration có `.down.sql`.

## Review Focus

1. Sửa tiếp trong lúc một gói đang gửi → thay đổi mới nằm ở gói sau, không mất (Task 5).
2. Gói lỗi khi còn thay đổi chờ → tải lại từ DB, bỏ hàng chờ, báo rõ; chữ đang gõ trong bảng chi tiết còn nguyên (Task 5, 7).
3. Hai lượt chuyển cha đồng thời vào cùng một cha → không trùng số, một cha không bao giờ cấp lại số (Task 4).
4. Chuỗi có dấu tiếng Việt, dấu nháy, `\`, chuỗi rỗng, mô tả dài → lưu và đọc lại y nguyên (Task 4).
5. API tắt khi mở ứng dụng → màn hình lỗi có nút thử lại, không hiện dữ liệu giả như thể là dữ liệu thật (Task 6).

---

### Task 1: Cấu hình và database local

**Files:** Create `.env.example`, `server/config.ts`, `server/config.test.ts`, `server/db/create-local.sql`, `docs/DATABASE_LOCAL.md`; Modify `.gitignore` (`!.env.example`), `package.json`

**Interfaces — Produces:** `loadConfig(env: Record<string, string | undefined>): { target: 'local' | 'supabase'; databaseUrl: string; migrationUrl: string; apiPort: number }` — ném lỗi tiếng Việt nêu **tên biến**, không in giá trị; `isLocalDatabase(url: string): boolean`

- [ ] Cài bốn thư viện.
- [ ] Test fail: thiếu hoặc sai `DB_TARGET` ném lỗi; đích nào lấy chuỗi của đích đó (`supabase`: chạy bằng `SUPABASE_DATABASE_URL`, migration bằng `SUPABASE_MIGRATION_URL`); `API_PORT` mặc định 8787, sai thì lỗi; thông báo lỗi không chứa giá trị chuỗi kết nối.
- [ ] Cài đặt, test pass.
- [ ] `create-local.sql`: tạo role `mypm` (đặt mật khẩu bằng `\password mypm`, không ghi mật khẩu trong file), database `mypm`, `mypm_test` do `mypm` sở hữu; không đụng gì khác. `.env.example` liệt kê biến ở mục 5 spec cùng `TEST_DATABASE_URL`, không có giá trị.
- [ ] **Chủ dự án:** chạy script bằng `psql`, tạo `.env.local`. Tài liệu `DATABASE_LOCAL.md` ghi từng lệnh PowerShell, cách bật, tắt server bằng `pg_ctl`.

### Task 2: Schema, migration và seed

**Files:** Create `server/db/schema.ts`, `server/db/client.ts`, `server/migrations/*` (kèm `.down.sql`), `server/db/seed.ts`, `server/db/rows.ts`, `server/db/rows.test.ts`, `server/db/schema.db.test.ts`, `drizzle.config.ts`, `scripts/db.mjs`, `scripts/ts-resolve.mjs`; Modify `package.json`, `vitest.config.ts`

**Interfaces:**
- Consumes: `loadConfig`, `createSeed`, `Item`
- Produces: bảng `items` đúng mục 6.1 spec; `createDb(url: string)`; `itemToRow(item: Item, sortOrder: number)`; lệnh `npm run db:migrate`, `db:rollback`, `db:seed`, `test:db`

- [ ] `scripts/ts-resolve.mjs`: dùng `module.registerHooks` để Node chạy được import không đuôi `.ts` (không thêm thư viện).
- [ ] Test fail: `itemToRow` giữ đủ trường, `urgent` thiếu thành `false`. `schema.db.test.ts`: migration lên rồi xuống rồi lên lại; ràng buộc từ chối `end_date < start_date`, status lạ, `code` trùng, `(parent_id, no)` trùng.
- [ ] `vitest.config.ts`: `npm test` bỏ qua `*.db.test.ts`; `test:db` chạy riêng, môi trường node, từ chối nếu `TEST_DATABASE_URL` không phải database `_test` trên máy local.
- [ ] Seed: từ chối DB có dữ liệu trừ khi `--reset`; đích `supabase` đòi thêm `--confirm-supabase` (giai đoạn này luôn từ chối); đặt sequence `uid` theo ID lớn nhất.
- [ ] `npm run test:db` pass; `npm run db:migrate` và `db:seed` trên `mypm`: 318 dòng.

### Task 3: API đọc

**Files:** Create `server/app.ts`, `server/app.test.ts`, `server/read/items.ts`, `server/read/items.db.test.ts`, `server/node.ts`, `scripts/dev.mjs`; Modify `vite.config.ts` (proxy `/api`), `package.json` (`dev`)

**Interfaces — Produces:** `createApp(deps: { target: 'local' | 'supabase'; withDb: <T>(run: (db) => Promise<T>) => Promise<T> }): Hono`; `GET /api/items` → `{ "items": [...] }` theo `sort_order`, tên trường như `Item`; `GET /api/health` → `{ ok: boolean, target }`

- [ ] Test fail: dữ liệu đọc về qua `isItems` **bằng đúng** `createSeed()` (kể cả thứ tự con, `parentId: null`, trường tùy chọn không có thì vắng); health báo `ok: false` khi DB lỗi, không lộ chuỗi kết nối; địa chỉ lạ trong `/api` trả 404.
- [ ] Cài đặt: một câu lệnh, database đóng gói JSON, Worker chuyển nguyên chuỗi.
- [ ] `npm run dev` chạy API và Vite, tắt một thì tắt cả; test, build pass.

### Task 4: API ghi — mục chính sách ghi phía server

**Files:** Create `src/modules/projects/domain/changes.ts`, `server/write/policy.ts`, `server/write/schema.ts`, `server/write/apply.ts`, `server/write/schema.test.ts`, `server/write/apply.db.test.ts`; Modify `server/app.ts`

**Interfaces — Produces:**
- `type Change = { op: 'patch'; id: string; fields: Partial<Pick<Item, 'name' | 'description' | 'status' | 'urgent' | 'start' | 'end'>> } | { op: 'move'; id: string; parentId: string }`
- `MAX_CHANGES = 500`; `parseChangeSet(body: unknown): Change[] | null`
- `POST /api/changes` thân `{ changes }` → `{ moved: { id: string; no: number | null }[] }`; 400 khi sai dạng, 409 khi trái quy tắc, 500 chung

- [ ] Test fail, dạng: trường ngoài danh sách (`uid`, `code`, `no`, `parentId`) bị từ chối; gói rỗng, 501; ngày không tồn tại; tên quá 200, mô tả quá 10000 ký tự.
- [ ] Test fail, DB: cả gói trong một transaction (một thay đổi sai thì không gì được ghi); chỉ trường gửi lên đổi; `move` cấp `no` bằng số lớn nhất đã cấp cộng một khi khóa dòng cha, đưa mục xuống cuối, từ chối sai cấp; hai `move` song song không trùng số; id không có → 409; chuỗi đặc biệt lưu y nguyên; gói 200 `patch` dùng số câu lệnh không đổi.
- [ ] `policy.ts` là nơi **duy nhất** quyết định xung đột (hiện: lưu sau thắng), có chú thích chỗ cần đổi khi nâng cấp.
- [ ] `test:db`, `test` pass.

### Task 5: Lớp đồng bộ phía giao diện

**Files:** Create `src/modules/projects/sync/diff.ts`, `queue.ts`, `api.ts`, `policy.ts` và test cạnh từng file

**Interfaces:**
- Consumes: `Change`, `MAX_CHANGES`
- Produces:
  - `SAVE_IDLE_MS = 5000`, `SAVE_MAX_MS = 30000`, `isTextChange(change): boolean`
  - `diffItems(before: Items, after: Items): Change[]` — `move` đứng trước `patch`
  - `createQueue(deps: { send(changes): Promise<SaveResult>; onSaved(result): void; onFailed(error): void; now(): number })` → `{ push(changes): Promise<boolean>; flush(): Promise<boolean>; clear(): void; subscribe(listener): () => void; status(): { state: 'saved' | 'pending' | 'saving' | 'error'; count: number; dueAt: number | null } }`
  - `fetchItems(): Promise<Items>`, `sendChanges(changes, options?: { keepalive: boolean })`

- [ ] Test fail (`diff`): đổi tên, trạng thái, Urgent (tắt thì `false`), ngày; dời cả nhánh; chuyển cha sinh `move` và `patch` cho cha cũ hết con; hoàn tác sinh gói ngược; không đổi thì rỗng; không bao giờ gửi `uid`, `no`, `lastChildNo`, `code`.
- [ ] Test fail (`queue`, thời gian giả): gửi sau đúng 5000 ms yên; thao tác liên tục thì gửi ở 30000 ms; gộp cùng trường; thay đổi chữ gửi ngay kèm hàng chờ; hơn 500 thì chia gói theo thứ tự; trong lúc gửi có thay đổi mới thì sang gói sau; lỗi thì bỏ hàng chờ, `error`; không tự gửi lại.
- [ ] Test fail (`api`): phản hồi không qua `isItems` thì lỗi; hết giờ 15 giây.
- [ ] Cài đặt, test pass.

### Task 6: Store, trạng thái tải, thanh trạng thái

**Files:** Modify `store/data.ts`, `ProjectsModule.tsx`, `shared/ui/VersionFooter.tsx`, `app/App.tsx`, `modules/settings/SettingsModule.tsx`, `modules/projects/index.ts`; Create `shared/layout/StatusBarContext.ts`, `modules/projects/sync/useSync.ts`; test cạnh mã; sửa test cũ về lưu `localStorage` (yêu cầu đã đổi, ghi lý do)

**Interfaces — Produces:** store thêm `loadState: 'loading' | 'ready' | 'error'`, `load(): Promise<void>`, `updateText(id, patch): Promise<boolean>`; mọi action ghi đẩy `diffItems` vào hàng đợi; `VersionFooter({ status?: ReactNode })`

- [ ] Test fail: đang tải hiện `Đang tải…`; lỗi hiện nút `Thử lại`; không còn ghi dữ liệu dự án vào `localStorage`; action đổi dữ liệu ngay và đẩy đúng gói; phản hồi `moved` cập nhật `no`, `lastChildNo`; gói lỗi thì tải lại và hiện `Chưa lưu được`; còn thay đổi chờ thì `beforeunload` bị chặn; ẩn tab thì gửi ngay; quay lại tab khi không còn chờ thì tải lại; thanh trạng thái đúng bốn câu và `DB: …`; Cài đặt không còn nút đặt lại.
- [ ] `shared/` không import module: trạng thái truyền qua context.
- [ ] Test, build pass.

### Task 7: Save trong bảng chi tiết

**Files:** Modify `components/DetailPanel.tsx`, test cạnh mã

**Interfaces — Consumes:** `updateText`, `Dialog`, `Button`

- [ ] Test fail: gõ tên, mô tả không đổi store; nút `Save` chỉ bật khi có thay đổi; bấm Save gọi `updateText`; lỗi thì giữ chữ, hiện `Chưa lưu được` và nút `Thử lại`; đóng, chuyển mục khi chưa Save hiện hộp `Lưu`, `Bỏ`, `Ở lại`; đóng tab bị cảnh báo; đổi trạng thái, ngày vẫn tự lưu.
- [ ] Cài đặt; test, build pass.

### Task 8: Tài liệu và kiểm chứng

- [ ] `docs/DATA_WRITE_POLICY.md` (quy tắc đang áp dụng, hằng số, chỗ đổi khi nâng cấp); `AGENTS.md` (giai đoạn, lệnh, `server/`), BRD, `README.md`, `TRACEABILITY.md`, `CHANGE_LOGS.md`; `npm run version:stamp`.
- [ ] `npm test`, `npm run test:db`, `npm run build` pass.
- [ ] Trình duyệt trên DB local: bốn view; sửa rồi tải lại; kéo Gantt, Lịch, Mindmap; hoàn tác; tắt API giữa chừng; hai tab cùng sửa; 375px và 1366px; console không lỗi.
- [ ] Tự rà diff; kiểm diff không có bí mật.
