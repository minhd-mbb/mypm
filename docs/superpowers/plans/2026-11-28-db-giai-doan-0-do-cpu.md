# Kế hoạch giai đoạn 0 — Đo CPU của API trên Cloudflare

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biết API đọc toàn bộ mục và ghi một gói thay đổi tới Supabase tốn bao nhiêu CPU trên Workers gói Free.

**Architecture:** Worker thử riêng trong thư mục `probe/`, Hono và `postgres`, nối thẳng pooler transaction của Supabase, chỉ chạm bảng `probe_items`. Đo xong thì xóa Worker, bảng và thư mục.

**Tech Stack:** TypeScript, Hono, postgres.js, Wrangler.

**Spec:** [2026-11-28-database-api-design.md](../specs/2026-11-28-database-api-design.md), mục 4 giai đoạn 0 và mục 8. Đọc cùng [CLOUD_FLARE.md](../../../CLOUD_FLARE.md).

## Global Constraints

- Đây là **mã thử, sẽ bỏ**: chỉ test phần kiểm tra đầu vào; không đụng `src/`.
- Thư viện: chỉ `hono`, `postgres` (dependencies), `wrangler` (dev). Đã được đồng ý.
- Agent **không đọc, không in, không nhận qua chat** chuỗi kết nối Supabase. Chủ dự án tự nhập.
- Không commit, không push. Trước khi triển khai lên Cloudflare và trước khi xóa, **hỏi chủ dự án**.
- Chỉ đọc, ghi bảng `probe_items`. Mọi địa chỉ đòi header `x-probe-token`.
- Kết nối: `max: 1`, `prepare: false`, `ssl: 'require'`; cổng 6543.
- **Sửa đổi sau lần đo 1 (chủ dự án chọn):** nối qua Hyperdrive đã tắt bộ đệm; binding `HYPERDRIVE`;
  `max: 5`, không đặt `prepare: false` và `ssl` (thay dòng "Kết nối" ở trên). Chủ dự án tự tạo cấu hình
  Hyperdrive. Task 3 xóa thêm cấu hình này. Không dùng dịch vụ Cloudflare khác.
- Đạt: phân vị 99 của CPU ≤ 10 ms ở cả hai địa chỉ và không lượt nào bị cắt vì vượt CPU.

## Review Focus

1. Pooler transaction cùng cơ chế gửi nối tiếp của `postgres` có thể treo hoặc trả nhầm dòng → mỗi lượt chỉ một câu lệnh, `measure.mjs` kiểm số dòng trả về (Task 1, 2).
2. Lượt đầu sau khi Worker nguội tốn hơn → báo riêng (Task 2).
3. Không có token hoặc sai token → 401, không mở kết nối DB (Task 1).
4. Gói quá 500 thay đổi hoặc sai dạng → 400, không mở kết nối DB (Task 1).
5. Bảng thử phải khóa với Data API của Supabase (Task 2).

---

### Task 1: Worker thử

**Files:** Create `probe/src/changes.ts`, `probe/src/changes.test.ts`, `probe/src/worker.ts`, `probe/wrangler.jsonc`, `probe/setup.sql`, `probe/teardown.sql`, `probe/measure.mjs`; Modify `package.json`, `.gitignore`

**Interfaces — Produces:**
- `parseChanges(body: unknown): { id: number; name: string }[] | null` — mảng 1 đến 500 phần tử, `id` nguyên dương, `name` chuỗi tối đa 200 ký tự
- `GET /read` → `{ count: number, items: [...] }`; `POST /write` thân `{ changes }` → `{ updated: number }`
- Biến Worker: `DATABASE_URL`, `PROBE_TOKEN`

- [ ] **Step 1:** `npm install hono postgres` và `npm install -D wrangler`. Thêm `.dev.vars` và `.wrangler/` vào `.gitignore`.
- [ ] **Step 2: Test fail** cho `parseChanges`: nhận 1 và 500 phần tử; từ chối rỗng, 501, `id` 0 hoặc lẻ, `name` thiếu hoặc dài quá, thân không phải object. Test cho `worker.ts` bằng `app.request`: thiếu token → 401, sai thân → 400, cả hai không cần `DATABASE_URL`.
- [ ] **Step 3:** `npm test` → fail.
- [ ] **Step 4: Cài đặt.** `/read`: một câu `select` liệt kê cột, sắp theo `id`. `/write`: **một** câu `update … from jsonb_to_recordset(…)`. Đóng kết nối bằng `ctx.waitUntil(sql.end())`. Lỗi trả 500 với thông báo chung. `wrangler.jsonc`: tên `mypm-probe`, `compatibility_flags: ["nodejs_compat"]` (`postgres` cần), `observability` bật.
- [ ] **Step 5: SQL.** `setup.sql`: tạo `probe_items` (cột tương đương bảng `items` ở mục 6.1), nạp 318 dòng bằng `generate_series`, `enable row level security` không kèm policy. `teardown.sql`: `drop table if exists probe_items`.
- [ ] **Step 6: `measure.mjs`:** nhận URL và đọc token từ `probe/.dev.vars`; gọi 1 lượt đầu, rồi 100 lượt `/read` và 100 lượt `/write` (gói 50 thay đổi), thêm 20 lượt gói 200; kiểm `count === 318` và `updated` đúng; in số lỗi theo mã HTTP.
- [ ] **Step 7:** `npm test`, `npm run build`, `npx wrangler deploy --dry-run -c probe/wrangler.jsonc` → pass.

### Task 2: Triển khai và đo

- [ ] **Step 1 (chủ dự án):** chạy `probe/setup.sql` trong SQL Editor của Supabase.
- [ ] **Step 2 (chủ dự án):** `npx wrangler login`; `npx wrangler secret put DATABASE_URL -c probe/wrangler.jsonc` rồi dán chuỗi pooler transaction (cổng 6543).
- [ ] **Step 3:** Agent sinh `PROBE_TOKEN` ngẫu nhiên vào `probe/.dev.vars`, nạp làm secret.
- [ ] **Step 4:** Hỏi chủ dự án rồi `npx wrangler deploy -c probe/wrangler.jsonc`.
- [ ] **Step 5:** Mở `npx wrangler tail mypm-probe --format json` ghi vào file trong scratchpad, chạy `measure.mjs`. Lấy thời gian CPU từ log; log không có thì chủ dự án đọc CPU Time ở trang số liệu của Worker trên Cloudflare.
- [ ] **Step 6:** Ghi `docs/superpowers/specs/2026-11-28-ket-qua-do-cpu.md`: trung vị, phân vị 99, lớn nhất cho từng loại lượt; lượt đầu; số lỗi và lượt vượt CPU; kết luận Đạt hoặc Không đạt. Không ghi URL Worker, tên dự án Supabase hay token.
- [ ] **Step 7:** Không đạt thì dừng, trình chủ dự án phương án (Hyperdrive, gói trả phí, chia nhỏ dữ liệu) kèm số đo.

### Task 3: Dọn dẹp

- [ ] **Step 1:** Hỏi chủ dự án, rồi `npx wrangler delete -c probe/wrangler.jsonc`; chủ dự án chạy `teardown.sql`.
- [ ] **Step 2:** Xóa thư mục `probe/`. Giữ ba thư viện cho giai đoạn sau.
- [ ] **Step 3:** `npm test`, `npm run build` → pass; cập nhật `CHANGE_LOGS.md`, `TRACEABILITY.md`.
