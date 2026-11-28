# Kế hoạch thực hiện — Trạng thái mới và cờ Urgent

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đổi module Dự án sang 5 trạng thái và cờ Urgent theo ST-01 đến ST-13.

**Architecture:** Trạng thái, ngày, tiến độ, Urgent hiển thị của mục cha tính khi đọc trong `buildTree`. Thao tác cho cả nhánh là hàm thuần trong `domain/status.ts`; store giữ giá trị cũ để hoàn tác. Màu đi qua token và một lớp CSS `status-<tên>` dùng chung cho mọi view.

**Tech Stack:** React, TypeScript strict, Zustand, Tailwind, Radix UI (thêm `@radix-ui/react-toast`), Lucide, FullCalendar 7, React Flow, Vitest, React Testing Library.

**Spec:** [2026-11-28-trang-thai-va-urgent-design.md](../specs/2026-11-28-trang-thai-va-urgent-design.md). Đọc cùng [BRD_projects_status.md](../../../brd/BRD_projects_status.md).

## Global Constraints

- Làm trên nhánh `feat/status-and-urgent`. **Không commit, không push** khi chủ dự án chưa yêu cầu; mỗi task kết thúc bằng bước kiểm tra thay cho commit.
- TDD: viết test, chạy thấy fail đúng lý do, rồi mới viết mã.
- Thư viện mới duy nhất được phép: `@radix-ui/react-toast`.
- Mã hex chỉ khai báo trong `src/shared/styles/tokens.css`, đúng bảng mục 8 của spec.
- Quy tắc nghiệp vụ ở `domain/`; giao diện ghi dữ liệu qua `store/`.
- Nhãn trạng thái đúng nguyên văn: `To Do`, `In Progress`, `Done`, `Cancelled`, `Pending`, `Urgent`. Chữ giao diện còn lại bằng tiếng Việt.
- Giữ `version: 1` của store `mypm-data`.
- Chỉ đổi phần hiển thị trạng thái, Urgent, tiến độ; không dọn token cho phần khác (REQ-20261128-14).
- Đường dẫn dưới đây tính từ `src/`.

## Review Focus

1. Dữ liệu đã lưu từ bản cũ (không có `urgent`, ba trạng thái cũ) → nạp nguyên vẹn, không quay về seed (test ở Task 3).
2. Trạng thái lưu của mục cha đã cũ, khác trạng thái tính → số mục trong hộp xác nhận theo trạng thái tính (Task 2).
3. Sửa dữ liệu khác rồi mới gọi hoàn tác → không đổi gì (Task 3).
4. Bấm Hoàn tác khi bảng chi tiết đang mở → hoàn tác chạy, bảng không đóng (Task 6).
5. Phạm vi chỉ còn mục Cancelled, hoặc mục Cancelled nằm ngoài khoảng ngày của cha → không có `NaN`, thanh Gantt vẫn trong khung (Task 1 và 7).

---

### Task 1: Trạng thái, cờ Urgent và cách tính

**Files:**
- Modify: `modules/projects/domain/types.ts`, `domain/tree.ts`, `domain/validate.ts`, `shared/styles/tokens.css`, `shared/styles/index.css`, `views/ListView.tsx` và `views/GanttView.tsx` (chỉ phần phần trăm)
- Create: `modules/projects/domain/status.test.ts`
- Modify test: `domain/validate.test.ts`

**Interfaces — Produces:**
- `type Status = 'todo' | 'in_progress' | 'done' | 'cancelled' | 'pending'`; `STATUSES` theo đúng thứ tự đó
- `type ParentStatus = 'todo' | 'cancelled'`; `isClosed(status: Status): boolean` (done hoặc cancelled)
- `Item.urgent?: boolean`; `Computed.urgentShown: boolean`; `Computed.urgentCount: number`
- `progressPercent(node: Computed): number | null`
- `timeSpan(tree: Tree, rootIds: string[]): { first: string; last: string } | null` — ngày nhỏ nhất, lớn nhất của **mọi** mục trong các nhánh
- CSS: token `--color-status-<todo|progress|done|cancelled|pending>-<bg|text|border>`, `--color-flag-urgent-<bg|text|border|tint>`; lớp `.status-<Status>` và `.flag-urgent` đặt `--st-bg`, `--st-text`, `--st-border` (`in_progress` → lớp `.status-in_progress`)

- [ ] **Step 1: Viết test fail** trong `status.test.ts`, dựng cây nhỏ bằng helper `make(children: Partial<Item>[]): Items` (một epic `p`, các task `c1…`).

```ts
it.each([
  [['cancelled', 'cancelled'], 'cancelled'],
  [['done', 'done', 'cancelled'], 'done'],
  [['todo', 'todo'], 'todo'],
  [['pending', 'pending'], 'pending'],
  [['in_progress', 'in_progress'], 'in_progress'],
  [['todo', 'done'], 'in_progress'],
  [['todo', 'pending'], 'in_progress'],
  [['done', 'pending'], 'in_progress'],
])('con %j thì cha %s', (children, expected) => {
  expect(buildTree(make(children.map((status) => ({ status })))).byId.p.status).toBe(expected);
});
```

Thêm các test, mỗi cái một `it`:
- `tính lần lượt qua nhiều cấp` (ST-01): subtask đổi `done` thì task, epic, project, space đổi theo.
- `ngày bỏ qua con Cancelled` và `mọi con Cancelled thì lấy ngày từ tất cả con` (ST-12).
- `tiến độ bỏ mục Cancelled`: con `done`, `todo`, `cancelled` → `progressPercent` = 50.
- `không còn gì để tính thì tiến độ null`: mọi con `cancelled` → `null`; mục lá `cancelled` → `null`.
- `Urgent ẩn khi Done hoặc Cancelled` (`urgentShown` false), hiện lại khi đổi `todo`.
- `urgentCount đếm mọi cấp bên dưới`, không đếm mục ẩn; cờ của con không bật `urgentShown` của cha (ST-11).
- `chuyển hết con đi giữ trạng thái đã tính` (ST-13): dùng `moveItem`, cha cũ giữ `pending`.
- `timeSpan gồm cả mục Cancelled nằm ngoài ngày của cha`.
- Trong `validate.test.ts`: nhận `status: 'cancelled'`, `'pending'`, `urgent: true`, và mục không có `urgent`; từ chối `urgent: 'yes'`.

- [ ] **Step 2:** Chạy `npm test`. Mong đợi: các test mới fail, test cũ pass.
- [ ] **Step 3: Cài đặt** theo mục 6.1, 6.2 của spec. `progressPercent` = `Math.round(done / total * 100)`, `total === 0` → `null`; mục lá `cancelled` có `totalLeaves = 0`. Giữ tạm `STATUS_COLOR` (giá trị `var(--color-status-…-border)`, xóa ở Task 7). `ListView`, `GanttView` dùng `progressPercent`, `null` thì rộng 0.
- [ ] **Step 4:** Chạy `npm test` và `npm run build`. Mong đợi: pass cả hai.

### Task 2: Thao tác cho cả nhánh

**Files:** Create `modules/projects/domain/status.ts`; Modify `domain/status.test.ts`

**Interfaces:**
- Consumes: `buildTree`, `subtreeIds`, `isClosed`, `ParentStatus`
- Produces:
  - `setSubtreeStatus(items: Items, id: string, status: ParentStatus): { items: Items; previous: Record<string, Status>; changed: number; changedDone: number }`
  - `restoreStatuses(items: Items, previous: Record<string, Status>): Items`
  - `setUrgent(items: Items, id: string, urgent: boolean): Items`

- [ ] **Step 1: Viết test fail:**
  - `chuyển cả nhánh` (ST-04): mọi mục trong nhánh thành `cancelled`, nhánh khác giữ nguyên, trạng thái tính của gốc nhánh là `cancelled`.
  - `đếm theo trạng thái tính`: cha lưu `todo` nhưng tính là `done` (mọi con done), chuyển `todo` → `changed` gồm cả cha, `changedDone` = số mục đang tính là Done.
  - `đã đúng trạng thái thì không đếm`.
  - `restoreStatuses trả đúng giá trị cũ`: `restoreStatuses(r.items, r.previous)` bằng `items` ban đầu.
  - `bật Urgent bỏ qua mục Done và Cancelled` (ST-10), gồm cả khi gốc nhánh đang Done (trả về `items` cũ).
  - `tắt Urgent xóa mọi cờ trong nhánh`, kể cả cờ đang ẩn.
  - `đổi trạng thái nhánh giữ nguyên cờ`.
  - `id không tồn tại trả về items cũ`.
- [ ] **Step 2:** `npm test` → fail vì chưa có `status.ts`.
- [ ] **Step 3: Cài đặt** ba hàm. `changed`, `changedDone` đếm theo trạng thái **tính** trước khi đổi; `previous` giữ trạng thái **lưu** của mục có giá trị lưu bị đổi. Tắt cờ thì xóa trường `urgent`.
- [ ] **Step 4:** `npm test` → pass.

### Task 3: Store, hoàn tác và dữ liệu giả lập

**Files:** Modify `modules/projects/store/data.ts`, `domain/seed.ts`, `domain/tree.test.ts`; Create `store/data.test.ts`

**Interfaces — Produces** (thêm vào `useData`):
- `undo: { id: number; status: ParentStatus; changed: number; previous: Record<string, Status> } | null`
- `setSubtreeStatus(id: string, status: ParentStatus): void` — `changed === 0` thì không đặt `undo`
- `setUrgent(id: string, urgent: boolean): void`
- `undoStatus(): void`; `dismissUndo(): void`

- [ ] **Step 1: Viết test fail** (`data.test.ts`, gọi `useData.getState().reset()` trong `beforeEach`):
  - `chuyển nhánh rồi hoàn tác trả lại như cũ`, sau đó `undo` là `null`.
  - `it.each` cho `update`, `setDates`, `shift`, `move`, `setUrgent`, `reset`: sau thao tác `undo` là `null`, gọi `undoStatus()` không đổi `items`.
  - `không đặt được trạng thái trực tiếp cho mục cha`: `update('s1', { status: 'done' })` không đổi trạng thái lưu.
  - `hoàn tác không được lưu xuống localStorage`: JSON trong `mypm-data` không có khóa `undo`.
  - `nạp dữ liệu bản cũ`: ghi vào `localStorage` seed đã bỏ mọi `urgent`, chỉ dùng ba trạng thái cũ, đổi tên một mục; `await useData.persist.rehydrate()`; tên đổi còn nguyên.
- [ ] **Step 2:** `npm test` → fail.
- [ ] **Step 3: Cài đặt.** Thêm `partialize: (s) => ({ items: s.items })`. Mọi action ghi đặt `undo: null`. `undo.id` tăng dần để Toast khởi động lại bộ đếm.
- [ ] **Step 4: Dữ liệu giả lập.** Test trong `tree.test.ts`: `seed có đủ 5 trạng thái ở mục cuối nhánh và có Urgent đang hiện`. Sau khi sinh (không gọi thêm `rand`): subtask của `s1-p1-e1-t5` → `cancelled`; của `s1-p1-e2-t4` → `pending`; `s1-p1-e1-t3-u2` → `todo` + `urgent`; `s1-p1-e1-t3-u3` → `in_progress` + `urgent`.
- [ ] **Step 5:** `npm test` → pass, gồm test seed cũ (số lượng, ngày, tính lặp lại). `npm run build` → pass.

### Task 4: Nhãn trạng thái và ô chọn trạng thái

**Files:** Modify `modules/projects/components/common.tsx`; Create `components/StatusField.tsx`, `components/StatusField.test.tsx`

**Interfaces:**
- Consumes: lớp CSS Task 1, `setSubtreeStatus` (domain, để đếm trước) và action của store
- Produces:
  - `StatusIcon({ status, size?: 'sm' | 'md' })` — icon theo bảng mục 8, `aria-label` là nhãn
  - `StatusPill({ status })`; `UrgentFlag({ node, compact?: boolean })` — pill "Urgent" khi `urgentShown`, thêm pill số khi `urgentCount > 0` (`aria-label` "N mục con đang Urgent"); `compact` chỉ icon lửa
  - `statusSummary(node: Computed): string` — ví dụ `"In Progress, Urgent"`
  - `rowTone(node: Computed): { row: string; name: string }` — lớp nền tint, vạch trái; lớp `text-muted`, `line-through`
  - `StatusLegend()` — 5 trạng thái và Urgent
  - `StatusField({ node }: { node: Computed })` — thay `StatusSelect`, `StatusDot` (xóa hai cái cũ khi Task 5, 7 không còn dùng)

- [ ] **Step 1: Viết test fail** (`StatusField.test.tsx`):
  - `mục cuối nhánh chọn được 5 trạng thái` và chọn `pending` ghi ngay, không hiện hộp thoại.
  - `mục cha chỉ chọn được To Do và Cancelled`: mục cha In Progress có option "In Progress" bị `disabled`; các option bật chỉ là To Do, Cancelled.
  - `mục cha hỏi xác nhận`: chọn Cancelled → hộp thoại tên `Chuyển N mục sang Cancelled?`, mô tả `Trong đó M mục đã Done. Có thể hoàn tác ngay sau đó.` (M = 0 thì chỉ câu sau); focus ở `Hủy`.
  - `Hủy không đổi gì`; `Chuyển đổi cả nhánh và đặt undo`.
- [ ] **Step 2:** `npm test` → fail.
- [ ] **Step 3: Cài đặt** bằng `<select aria-label="Trạng thái">` tô theo lớp trạng thái, có `StatusIcon`; hộp xác nhận dùng `shared/ui/Dialog`.
- [ ] **Step 4:** `npm test` → pass.

### Task 5: Danh sách và bảng chi tiết

**Files:** Modify `views/ListView.tsx`, `components/DetailPanel.tsx`; Create `views/ListView.test.tsx`, `components/DetailPanel.test.tsx` (bọc `MemoryRouter`)

**Interfaces — Consumes:** mọi thứ của Task 4, `progressPercent`, `setUrgent`

- [ ] **Step 1: Viết test fail:**
  - ListView: `tiến độ hiện — khi không còn gì để tính` (không có `NaN`); `dòng Urgent có nhãn Urgent`; `mục cha hiện số mục con Urgent`; `mục Urgent đã Done không có nhãn`.
  - DetailPanel: nút tên `Urgent` có `aria-pressed`, bấm thì bật cả nhánh; mục Done hoặc Cancelled thì nút `disabled` và hiện `Không bật tắt được khi mục đã Done hoặc Cancelled`; tiến độ `null` hiện `Không có mục nào để tính tiến độ`.
- [ ] **Step 2:** `npm test` → fail.
- [ ] **Step 3: Cài đặt** theo mục 7.1, 7.2. Dòng và mục con dùng `rowTone`; điện thoại hiện `StatusIcon` và `UrgentFlag compact`. Với mục cha, câu ghi chú giữ `x/y mục cuối nhánh đã xong`.
- [ ] **Step 4:** `npm test` và `npm run build` → pass.

### Task 6: Toast và hoàn tác

**Files:** Create `shared/ui/Toast.tsx`, `shared/ui/Toast.test.tsx`, `modules/projects/components/UndoToast.tsx`, `components/UndoToast.test.tsx`; Modify `ProjectsModule.tsx`, `package.json`

**Interfaces — Produces:** `Toast({ open, message, action?: { label: string; onClick: () => void }, duration = 10000, onClose })`

- [ ] **Step 1:** `npm install @radix-ui/react-toast` (MIT, đã được đồng ý).
- [ ] **Step 2: Viết test fail:**
  - Toast: hiện `message` và nút hành động; nút đóng tên `Đóng thông báo` gọi `onClose`; sau 9999 ms chưa đóng, 10000 ms thì đóng (fake timers); đang trỏ vào vùng thông báo thì quá 10 giây vẫn mở.
  - UndoToast: hiện `Đã chuyển N mục sang Cancelled.`; bấm `Hoàn tác` trả lại dữ liệu và ẩn; gỡ component thì `undo` là `null`.
  - `bấm Hoàn tác khi Drawer đang mở không đóng Drawer`: dựng `Drawer` mở cùng `UndoToast`, `onClose` của Drawer không được gọi.
- [ ] **Step 3:** `npm test` → fail.
- [ ] **Step 4: Cài đặt.** Viewport góc dưới phải, `z-[60]`, `pointer-events-auto`; dưới 640px nằm trên thanh dưới và chừa `env(safe-area-inset-bottom)`; tôn trọng `prefers-reduced-motion`. `label` của provider là `Thông báo`. `UndoToast` đặt `key={undo.id}`, render trong `ProjectsModule` ngoài `Routes`.
- [ ] **Step 5:** `npm test` và `npm run build` → pass.
- [ ] **Step 6: Kiểm thật** (`preview_start`): mở chi tiết mục cha, chuyển Cancelled, bấm Hoàn tác bằng chuột; lặp lại bằng bàn phím (F8 rồi Tab, Enter). Nếu bàn phím không tới được Toast khi bảng đang mở, **dừng và báo chủ dự án** kèm phương án.

### Task 7: Gantt, Lịch, Mindmap

**Files:** Modify `views/GanttView.tsx`, `views/CalendarView.tsx`, `views/MindmapView.tsx`, `domain/types.ts` (xóa `STATUS_COLOR`), `shared/styles/index.css`, `components/common.tsx`; Create `views/appearance.ts`, `views/appearance.test.ts`, `views/GanttView.test.tsx`

**Interfaces:**
- Consumes: `timeSpan`, `statusSummary`, `rowTone`, `StatusIcon`, `UrgentFlag`, lớp CSS Task 1
- Produces: `markClass(node: Computed): string` — `status-<status>`, thêm `mark-urgent` khi `urgentShown`, `mark-closed` khi đóng, `mark-cancelled` khi Cancelled; Gantt và Lịch cùng dùng

- [ ] **Step 1: Viết test fail:**
  - `markClass` cho bốn trường hợp: thường, urgent, done, cancelled.
  - GanttView: phạm vi có mục Cancelled sớm hơn ngày của cha thì mọi `[data-bar]` có `left` ≥ 0; phạm vi toàn Cancelled không có style chứa `NaN`; `aria-label` của thanh chứa `statusSummary`.
- [ ] **Step 2:** `npm test` → fail.
- [ ] **Step 3: Gantt.** Khung thời gian và vị trí cuộn đầu dùng `timeSpan`. Thanh theo mục 7.2: nền, viền từ `--st-*`; mục cha tiến độ là dải 4px màu viền ở đáy; icon khi rộng ≥ 18px; viền hồng 2px và icon lửa khi urgent; đóng thì opacity 0.55; Cancelled viền đứt. Cột tên dùng `rowTone(node).name`.
- [ ] **Step 4: Lịch.** Mỗi sự kiện: `color` = `var(--color-status-…-bg)`, `contrastColor` = token chữ, `className` = `markClass`; icon và nhãn đọc màn hình qua `eventContent`. CSS viền đặt trong `index.css`.
- [ ] **Step 5: Mindmap.** `StatusIcon` thay `StatusDot`; thẻ urgent nền tint, vạch trái; `UrgentFlag compact` và số đếm; chữ theo `rowTone`.
- [ ] **Step 6:** Xóa `STATUS_COLOR`, `StatusDot`, `StatusSelect`. Tìm lại hai tên đó trong `src/`: không còn.
- [ ] **Step 7:** `npm test` và `npm run build` → pass.

### Task 8: Tài liệu và kiểm chứng

**Files:** Modify `brd/BRD_myPM.md`, `brd/BRD_projects_status.md`, `UI-DESIGN.md`, `TRACEABILITY.md`, `CHANGE_LOGS.md`, `version.json`

- [ ] **Step 1:** BRD: thay BR-02, phần trạng thái BR-04, chỉnh BR-01, BR-03, mục 3.1, 3.6; BRD trạng thái chuyển `Đã làm`, ghi hai quy tắc đã chốt (cờ ẩn khi đóng; `—`).
- [ ] **Step 2:** `UI-DESIGN.md`: mục 1.4 (bảng token mới), 4 (icon), 5.0 (`Toast`, component module), 5.2 (cách làm nổi Urgent), 8.
- [ ] **Step 3:** `npm run version:stamp`, `npm test`, `npm run build`. Mong đợi: pass, không cảnh báo mới.
- [ ] **Step 4:** Thủ công trên `npm run dev` rồi `npm run preview`: bốn view và chi tiết ở 375px và 1366px, sáng và tối; đặt lại dữ liệu để thấy mục mới; kéo đổi cha trên Mindmap; kéo thanh Gantt và sự kiện lịch; dữ liệu lưu từ bản cũ; console không lỗi, không vi phạm CSP; số build ở đáy khớp `version.json`.
- [ ] **Step 5:** Điền `TRACEABILITY.md` (contract, code, test, thủ công, trạng thái `Đã làm`) và `CHANGE_LOGS.md`.
- [ ] **Step 6:** Review: `superpowers:requesting-code-review`. Dùng subagent chỉ khi chủ dự án đồng ý; không thì tự rà diff và nói rõ là chưa có review độc lập.
