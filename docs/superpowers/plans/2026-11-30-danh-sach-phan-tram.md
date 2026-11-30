# Kế hoạch: cột % hoàn thành và ô nhập gọn ở Danh sách

> **Cho agent thực hiện:** dùng skill `superpowers:executing-plans`, làm từng tác vụ trong phiên (AGENTS.md).
> Các bước dùng ô `- [ ]` để theo dõi.

**Mục tiêu:** thêm % hoàn thành (nhập ở mục cuối nhánh, cộng dồn theo số ngày), ô ngày và % gọn, đường kẻ phần
trống ở Danh sách.

**Cách làm:** quy tắc đặt trong `domain/`; thêm một trường `progress` đi xuyên domain → so khác biệt → API →
database; giao diện chỉ đọc `progressPercent` và gọi `store`.

**Công nghệ:** hiện có (React, Zustand, Hono, Drizzle, zod, Vitest). Không thêm thư viện.

**Spec:** [../specs/2026-11-30-danh-sach-phan-tram-design.md](../specs/2026-11-30-danh-sach-phan-tram-design.md)

## Ràng buộc chung

- `%` là số nguyên 0–100; `Item.progress` tùy chọn, **vắng nghĩa là 0** (ghi 0 thì xóa trường).
- Bảng quy tắc trạng thái và %: spec mục 3.1; mục cha: mục 3.2 (tối đa 99 khi còn việc, tối thiểu 1 khi đã có).
- Không commit, push (chỉ khi chủ dự án yêu cầu). Làm trên nhánh `feat/list-percent`.
- Không chạy lệnh ghi lên Supabase; `npm run test:db` chỉ trên database `_test`; không đọc `.env.local`.
- Chữ giao diện và tên test tiếng Việt. Không thêm component vào bộ dùng chung.

## Rà soát trọng tâm

1. Xóa trắng ô % rồi rời ô: giữ giá trị cũ, không thành 0 (tác vụ 3).
2. Nhập `101`, `-1`, `12.5`: bị bỏ (tác vụ 1, 3).
3. Lăn chuột trên ô % đang focus khi cuộn bảng: không đổi giá trị (tác vụ 3).
4. Dữ liệu cũ hoặc bản cũ ghi: Done không có `progress` hiện 100, To Do còn 40 hiện 0 (tác vụ 1).
5. Hoàn tác Cancelled cả nhánh và hoàn tác xóa: % trở lại đúng (tác vụ 1, 2).

---

### Tác vụ 1: Quy tắc % trong domain

**File:** tạo `src/modules/projects/domain/progress.ts`, `progress.test.ts`; sửa `domain/types.ts`, `tree.ts`,
`status.ts`, `remove.ts`, `validate.ts`, `seed.ts`.

**Giao diện tạo ra:**
- `Item.progress?: number`; `Computed.doneWork: number` (Σ % × ngày), `Computed.totalWork: number` (Σ ngày).
- `progress.ts`: `leafProgress(item: Pick<Item,'status'|'progress'>): number` (số hiển thị: done 100, todo 0,
  in_progress và pending tối đa 99, cancelled giữ);
  `storeProgress(item: Item, value: number): Item`;
  `withStatus(item: Item, status: Status): Item`; `withProgress(item: Item, value: number): Item`;
  `setLeafProgress(items: Items, id: string, value: number): Items` (trả nguyên `items` khi: không có mục, có
  con, Cancelled, giá trị không nguyên hoặc ngoài 0–100, không đổi gì).
- `progressPercent(node: Computed): number | null`: lá trả `leafProgress`; cha trả theo `doneWork/totalWork`,
  `null` khi `totalWork === 0`.
- `setSubtreeStatus(...).previous` và `restoreStatuses` dùng `Record<string, Pick<Item,'status'|'progress'>>`.

- [ ] Viết test `progress.test.ts`:
  - `it.each` đủ từng dòng bảng 3.1, so cặp `[status, leafProgress]`; ví dụ `done` → chọn `pending` ra
    `['pending', 99]`; `todo` nhập 40 ra `['in_progress', 40]`; `done` nhập 0 ra `['todo', 0]`; `pending` nhập
    100 ra `['done', 100]`.
  - `setLeafProgress` với `101`, `-1`, `12.5`, mục cha, mục Cancelled: `toBe(items)`.
  - `leafProgress({status:'done'}) === 100`, `leafProgress({status:'todo', progress:40}) === 0`.
  - Ví dụ 3.2: Task A hai subtask 1 ngày Done, Task B 8 ngày To Do → Epic 20.
  - Chặn: 999 ngày Done + 1 ngày In Progress 0% → 99; 1 ngày In Progress 1% + 999 ngày To Do → 1.
  - Lá và nhánh Cancelled không tính; mọi con Cancelled → cha `null`, lá vẫn trả số đã lưu.
  - Đặt cả nhánh To Do → mọi lá 0; Cancelled → giữ số đang hiển thị; `restoreStatuses` trả `toEqual(items)`.
  - Mục cha mất con cuối (`removeSubtree`, `moveItem`) giữ % đã tính.
  - `isItem` từ chối `progress: 101`, `'5'`; nhận vắng và `0`.
- [ ] Sửa `status.test.ts` test `tiến độ bỏ mục Cancelled` (vẫn 50 với các mục cùng số ngày) và
  `không còn gì để tính thì tiến độ null` (cha `null`, lá `c1` ra `0`).
- [ ] `npx vitest run src/modules/projects/domain` → FAIL vì chưa có `progress.ts`.
- [ ] Cài đặt. Trong `buildTree`, lá: `totalWork` = số ngày (0 nếu Cancelled), `doneWork` = `leafProgress` ×
  `totalWork`; cha: cộng các con. `removeSubtree`, `moveItem` ghi `progressPercent` của cha cũ bằng
  `storeProgress` (bỏ qua khi `null`). Seed: trong `addSamples`, mục lá `in_progress` nhận lần lượt 20, 40, 60,
  80 (không dùng bộ ngẫu nhiên).
- [ ] `npx vitest run src/modules/projects/domain` → PASS.

### Tác vụ 2: Đồng bộ, API, database

**File:** sửa `domain/changes.ts`, `sync/diff.ts`, `sync/apply.ts`, `store/data.ts`, `server/db/schema.ts`,
`server/db/rows.ts`, `server/read/items.ts`, `server/write/schema.ts`, `server/write/policy.ts`; tạo
`server/migrations/0004_item_progress.sql` (sinh bằng `npm run db:generate -- --name item_progress`) và
`0004_item_progress.down.sql`. Test: `sync/diff.test.ts`, `store/data.test.ts`, `server/db/rows.test.ts`,
`server/write/schema.test.ts`, `server/write/apply.db.test.ts`.

**Giao diện:** dùng tác vụ 1. Tạo ra `PatchFields.progress?: number`;
`useData().setProgress(id: string, value: number): void`.

- [ ] Viết test:
  - diff: `setLeafProgress` 40 trên lá To Do ra `fields: { status: 'in_progress', progress: 40 }`; về 0 gửi
    `progress: 0`; vắng và 0 coi như nhau.
  - apply: patch `progress: 0` thì mục không còn trường `progress`.
  - store: `setProgress` đổi mục và trạng thái; `update(id,{status:'done'})` ra 100; xóa Subtask rồi Hoàn tác thì
    % mục cha như cũ.
  - schema API: nhận `progress` 0 và 100; từ chối -1, 101, 1.5, `'1'`.
  - rows: dòng có `progress: 0` khi vắng.
  - db: ghi `progress` 40 đọc lại 40; ghi 0 thì trường vắng. (`items.db.test.ts` sẵn có so cả dữ liệu mẫu.)
- [ ] `npm test` → FAIL ở các test mới.
- [ ] Cài đặt. Cột: `integer('progress').notNull().default(0)`, check `items_progress_check` 0–100. Đọc:
  `'progress', nullif(progress, 0)` trong `jsonb_strip_nulls`. Ghi: thêm nhánh `c.fields ? 'progress'`. Hoàn tác
  xóa trong `data.ts` trả cả `progress` của mục cha. File down: xóa constraint rồi cột.
- [ ] `npm test` → PASS (trừ test giao diện đổi ở tác vụ 3). `npm run test:db` → PASS.
- [ ] Kiểm rollback trên database `_test`: test trong `schema.db.test.ts` nếu đã có mẫu rollback, theo mẫu đó.

### Tác vụ 3: Cột %, ô gọn, bảng chi tiết

**File:** tạo `components/NumberInput.tsx` (thay `DurationInput.tsx`, sửa nơi dùng ở `CreatePanel.tsx`,
`DetailPanel.tsx`); sửa `views/ListView.tsx`, `shared/styles/index.css`. Test: tạo
`views/Progress.test.tsx`; sửa `DetailPanel.test.tsx`.

**Giao diện:** `NumberInput({ value: number; min: number; max: number; onCommit: (n: number) => void; ...input })`:
áp dụng khi Enter hoặc rời ô; trống, không nguyên, ngoài khoảng thì trả giá trị cũ; Esc bỏ chữ đang gõ; sự kiện
lăn chuột làm ô mất focus. Class CSS `.field-quiet` dùng cùng `.field`.

- [ ] Viết test `Progress.test.tsx` (theo cách dựng của `ListView.test.tsx`):
  - Có cột tiêu đề `%` ngay trước `Tiến độ`.
  - Dòng lá có ô tên `% hoàn thành của <tên>`; gõ 100 + Enter thì mục Done; thanh `progressbar` tên
    `Tiến độ của <tên>` có `aria-valuenow="100"`.
  - Dòng cha và lá Cancelled không có ô nhập, hiện chữ `x%`.
  - Xóa trắng, gõ `101`, `12.5` rồi rời ô: giá trị giữ nguyên.
  - Esc trả chữ cũ; `fireEvent.wheel` trên ô đang focus thì ô mất focus, giá trị không đổi.
  - Ô ngày và ô % ở Danh sách có class `field-quiet`.
  - Bảng chi tiết: ô `% hoàn thành` nhập được ở lá, bị vô hiệu ở mục cha và lá Cancelled.
- [ ] Sửa `DetailPanel.test.tsx` `không còn gì để tính tiến độ thì nói rõ`: chỉ còn `TASK`; `LEAF` Cancelled
  hiện % bị vô hiệu.
- [ ] `npx vitest run src/modules/projects` → FAIL ở test mới.
- [ ] Cài đặt. Cột %: `hidden w-20 text-right md:table-cell`; bảng `md:min-w-[1112px]`. Ô % theo quy tắc
  `detailed` như cột khác. Cột Tiến độ chỉ còn thanh. Quy tắc CSS đặt ngoài `@layer`: khi **không** `:hover` và
  không `:focus` thì viền và nền trong suốt, `::-webkit-calendar-picker-indicator` và nút tăng giảm có
  `opacity: 0`; không đổi kích thước.
- [ ] `npm test` → PASS.

### Tác vụ 4: Đường kẻ phần trống

**File:** sửa `views/ListView.tsx`, `shared/styles/index.css`. Test: `views/ListView.test.tsx`.

- [ ] Viết test: dưới bảng có phần tử `[data-list-filler]` mang `aria-hidden="true"`; số `row` trong bảng không
  đổi.
- [ ] Chạy → FAIL.
- [ ] Cài đặt: bọc bảng và phần lấp trong khối cột `min-h-full` cùng `min-width` của bảng; phần lấp `flex-1`,
  nền `repeating-linear-gradient` 1px mỗi `--row-h`, màu bằng viền dòng (sáng, tối). Dòng dữ liệu cao đúng
  `--row-h`: 40px, cảm ứng 56px.
- [ ] Chạy → PASS. Chiều cao thật kiểm ở tác vụ 6.

### Tác vụ 5: Tài liệu và phiên bản

- [ ] `brd/BRD_myPM.md` (BR-03 mới, BR-04, bảng views, LOC-04 giữ), `brd/BRD_projects_status.md` (ST-12, ST-15,
  quy tắc liên kết %), `UI-DESIGN.md` (mục 5 `NumberInput`, ô gọn; mục 8 Danh sách), `docs/DATA_WRITE_POLICY.md`
  (đổi % tự lưu), `TRACEABILITY.md`, `CHANGE_LOGS.md`, trạng thái spec `đã duyệt`.
- [ ] `npm run version:stamp`.

### Tác vụ 6: Kiểm chứng

- [ ] `npm test`, `npm run test:db`, `npm run build` → đều đạt.
- [ ] `npm run db:migrate` trên **local** (chỉ khi chắc `DB_TARGET=local`; không đọc được `.env.local` nên hỏi
  chủ dự án), rồi thử trên trình duyệt 1366px và 375px, sáng và tối: ô gọn khi trỏ và focus, đường kẻ khớp
  dòng, nhập % và tải lại trang. Trang cần đăng nhập thì chủ dự án đăng nhập.
- [ ] Đề xuất review độc lập bằng subagent (đụng dữ liệu); chỉ chạy khi được đồng ý.
