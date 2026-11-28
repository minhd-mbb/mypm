# Kế hoạch thực hiện — Danh sách: dot trạng thái, bấm dòng, cột TT

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đổi trạng thái bằng một cú bấm trên Danh sách, mở nhánh bằng cách bấm dòng, thêm cột TT.

**Architecture:** `Tooltip` dùng chung bọc Radix. Hộp xác nhận tách thành hook để `StatusField` (bảng chi tiết) và `StatusDots` (Danh sách) dùng chung. Số TT là hàm thuần tính từ các dòng đang hiện.

**Tech Stack:** React, TypeScript strict, Tailwind, Radix UI (thêm `@radix-ui/react-tooltip`), Vitest, React Testing Library.

**Spec:** [2026-11-28-danh-sach-dot-tt-design.md](../specs/2026-11-28-danh-sach-dot-tt-design.md)

## Global Constraints

- Làm trên nhánh `feat/status-and-urgent` (đang có thay đổi REQ-20261128-22, -23 chưa commit). **Không commit, không push** khi chủ dự án chưa yêu cầu.
- TDD: test fail đúng lý do rồi mới viết mã.
- Thư viện mới duy nhất: `@radix-ui/react-tooltip`.
- Màu qua token; không hex ngoài `shared/styles/tokens.css`; không dùng thuộc tính `title` cho phần mới.
- Không đổi URL, mã `Item.id`, bảng chi tiết và các view khác. ID số và key thuộc REQ-20261128-25, không làm ở đây.
- Chữ nguyên văn: tiêu đề cột `TT`, `Công việc`, `Trạng thái`.
- Đường dẫn tính từ `src/`.

## Review Focus

1. Bấm chỗ trống trong ô hoặc bấm mũi tên không được mở nhánh hai lần rồi đóng lại (Task 3).
2. Bấm dot đang chọn, hoặc dot bị khóa ở mục cha, không ghi dữ liệu và không làm mất cơ hội hoàn tác (Task 2).
3. Bấm dot không được mở nhánh hoặc mở chi tiết (Task 2).
4. Bàn phím: Tab tới dot thấy tooltip, Enter đổi được trạng thái (Task 2).
5. Phạm vi là Task hoặc Subtask: TT bắt đầu từ `1` (Task 3).

---

### Task 1: `Tooltip`

**Files:** Create `shared/ui/Tooltip.tsx`, `shared/ui/Tooltip.test.tsx`; Modify `package.json`, `test/setup.ts` (nếu jsdom thiếu API)

**Interfaces — Produces:** `Tooltip({ content: string; children: ReactElement; side?: 'top' | 'bottom' | 'left' | 'right' })`, `side` mặc định `'top'`

- [ ] **Step 1:** `npm install @radix-ui/react-tooltip`.
- [ ] **Step 2: Test fail:** chưa trỏ thì không có `role="tooltip"`; `userEvent.hover` hiện tooltip đúng `content` mà không phải tua thời gian; `userEvent.tab` cũng hiện; Esc thì ẩn.
- [ ] **Step 3:** `npm test` → fail vì thiếu component.
- [ ] **Step 4: Cài đặt:** `delayDuration={0}`, render trong portal, `z-[70]`, lật khi sát mép (mặc định của Radix), nền `bg-ink`, chữ `text-surface`, 12px.
- [ ] **Step 5:** `npm test`, `npm run build` → pass.

### Task 2: Nút dot trạng thái

**Files:** Create `modules/projects/components/useStatusChange.tsx`, `components/StatusDots.tsx`, `components/StatusDots.test.tsx`; Modify `components/StatusField.tsx`, `components/common.tsx`, `views/ListView.tsx`, `views/ListView.test.tsx`

**Interfaces:**
- Consumes: `Tooltip`, `PARENT_STATUSES`, `STATUSES`, `STATUS_LABEL`, store `update`, `setSubtreeStatus`
- Produces:
  - `useStatusChange(node: Computed): { allowed: readonly Status[]; choose: (status: Status) => void; dialog: ReactNode }` — phần xác nhận chuyển từ `StatusField` sang, giữ nguyên chữ
  - `StatusDots({ node }: { node: Computed })`
  - `StatusLegend({ dots }: { dots?: boolean })`

- [ ] **Step 1: Test fail** (`StatusDots.test.tsx`, dựng như `StatusField.test.tsx`):
  - nhóm tên `Trạng thái` có 5 nút theo thứ tự `To Do, In Progress, Done, Cancelled, Pending`; chỉ trạng thái hiện tại `aria-pressed="true"`.
  - mục cuối nhánh bấm `Pending` đổi ngay, không có hộp thoại.
  - bấm dot đang chọn: `items` giữ nguyên tham chiếu, `undo` còn nguyên.
  - mục cha: `In Progress`, `Done`, `Pending` có `aria-disabled="true"`, bấm không đổi gì; bấm `Cancelled` hiện hộp `Chuyển 5 mục sang Cancelled?`; xác nhận thì cả nhánh đổi.
  - Tab tới nút `To Do` hiện tooltip `To Do`; nút bị khóa hiện `Done (tính từ cấp con)`; Enter đổi trạng thái.
  - Trong `ListView.test.tsx`: bấm dot không đổi số dòng và không mở chi tiết.
- [ ] **Step 2:** `npm test` → fail.
- [ ] **Step 3: Cài đặt:** nút `type="button"`, `size-6` và `pointer-coarse:size-11`; chấm `size-3.5`, đang chọn `size-5` có vòng 2px; nền và vòng dùng `--st-border` qua lớp `status-<Status>`; nút không cho phép mà không phải hiện tại thì mờ. Dùng `aria-disabled`, không dùng `disabled`, để tooltip vẫn hiện. Cột rộng `w-44`, `pointer-coarse:w-60`. `ListView` dùng `<StatusLegend dots />`. `StatusField` dùng lại hook, test cũ giữ nguyên.
- [ ] **Step 4:** `npm test`, `npm run build` → pass.

### Task 3: Cột TT, cột Công việc, bấm dòng

**Files:** Create `modules/projects/domain/outline.ts`, `domain/outline.test.ts`; Modify `views/ListView.tsx`, `views/ListView.test.tsx`

**Interfaces — Produces:** `rowNumbers(rows: readonly Pick<Item, 'id' | 'type' | 'parentId'>[]): Record<string, string>` — `rows` theo thứ tự hiển thị (cha đứng trước con); mục không đánh số thì không có khóa

- [ ] **Step 1: Test fail** (`outline.test.ts`):
  - Space, Project không có số; Epic của hai Project đánh `1, 2, 3` liên tiếp.
  - Task `2.1`, `2.2`; Subtask `2.1.1`.
  - gốc là Task: `1`, con `1.1`; gốc là Subtask: `1`.
  - bỏ các dòng của một Project đang đóng thì Epic sau được đánh lại từ số kế tiếp.
- [ ] **Step 2: Test fail** (`ListView.test.tsx`):
  - tiêu đề cột lần lượt bắt đầu bằng `TT`, `Công việc`.
  - dòng hiện đúng TT.
  - bấm vào ô Công việc (không trúng nút) mở rồi đóng cấp dưới; bấm nút mũi tên đổi đúng một lần; bấm tên không đổi số dòng; bấm ô của mục cuối nhánh không làm gì.
- [ ] **Step 3:** `npm test` → fail.
- [ ] **Step 4: Cài đặt** `rowNumbers` theo mục 5 của spec. `ListView`: cột TT `w-16`, `tabular-nums`, hiện mọi khổ; `onClick` đặt ở ô Công việc của mục cha, bỏ qua khi `target.closest('button')`; thêm `cursor-pointer`.
- [ ] **Step 5:** `npm test`, `npm run build` → pass.

### Task 4: Tài liệu và kiểm chứng

**Files:** Modify `brd/BRD_myPM.md`, `UI-DESIGN.md`, `TRACEABILITY.md`, `CHANGE_LOGS.md`, `README.md`, `version.json`

- [ ] **Step 1:** BRD 3.4; `UI-DESIGN.md` 5.0 (`Tooltip`, `StatusDots`), 5.2 (ngoại lệ nhóm dot), 6 (tooltip nêu tên nút chỉ có hình), 8.
- [ ] **Step 2:** `npm run version:stamp`, `npm test`, `npm run build` → pass.
- [ ] **Step 3:** Thủ công ở 375px, 768px, 1366px, sáng và tối: tooltip hiện ngay và không bị khung bảng cắt; bấm dot, xác nhận, hoàn tác; bấm dòng; TT; console không lỗi, không vi phạm CSP trên `npm run preview`.
- [ ] **Step 4:** Điền `TRACEABILITY.md`, `CHANGE_LOGS.md`.
- [ ] **Step 5:** Tự rà diff (không dùng subagent nếu chủ dự án chưa đồng ý) và nói rõ trong báo cáo.
