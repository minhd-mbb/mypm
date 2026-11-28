# Kế hoạch thực hiện — Chữ trạng thái, đổi màu, Hold

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Đổi Pending thành Hold, đổi màu To Do và Cancelled, thay dot bằng chữ chỉ thị.

**Architecture:** Chỉ đổi nhãn, token màu và component hiển thị; mã lưu `pending` và quy tắc giữ nguyên.

**Tech Stack:** React, TypeScript, Tailwind, Vitest, React Testing Library. Không thêm thư viện.

**Spec:** [2026-11-28-chu-trang-thai-hold-design.md](../specs/2026-11-28-chu-trang-thai-hold-design.md)

## Global Constraints

- Nhánh `feat/status-and-urgent`; không commit, push khi chưa được yêu cầu. TDD.
- Nhãn: `To Do`, `In Progress`, `Done`, `Cancelled`, `Hold`. Chữ: `T`, `P`, `D`, `C`, `H`.
- Mã lưu `pending` và `version: 1` giữ nguyên.
- Màu đúng bảng mục 3.2 của spec, chỉ khai báo ở `tokens.css`.
- Đường dẫn tính từ `src/`.

## Review Focus

1. Dữ liệu đã lưu có `pending` hiện đúng là Hold (Task 1).
2. Chữ bị khóa ở mục cha đậm như chữ bấm được, bấm vẫn không đổi gì (Task 2).
3. Chú giải đọc liền thành đúng tên, không bị tách chữ (Task 2).

### Task 1: Tên Hold và màu

**Files:** Modify `modules/projects/domain/types.ts`, `shared/styles/tokens.css`; test `StatusField.test.tsx`, `StatusDots.test.tsx`, `ListView.test.tsx`

- [ ] **Step 1:** Sửa test sang nhãn `Hold` (đổi yêu cầu); thêm test: mục cuối nhánh lưu `pending` hiện `Hold`.
- [ ] **Step 2:** `npm test` → fail.
- [ ] **Step 3:** `STATUS_LABEL.pending = 'Hold'`; hoán đổi giá trị `--color-status-todo-*` và `--color-status-cancelled-*` ở cả `:root` và `:root.dark`.
- [ ] **Step 4:** `npm test`, `npm run build` → pass.

### Task 2: Chữ chỉ thị và chú giải

**Files:** Đổi `components/StatusDots.tsx` → `StatusLetters.tsx` (cả test); Modify `components/common.tsx`, `views/ListView.tsx`

**Interfaces — Produces:** `STATUS_LETTER: Record<Status, string>` (trong `common.tsx`); `StatusLetters({ node })`; `StatusLegend({ letters?: boolean })`; xóa `StatusDot`

- [ ] **Step 1: Test fail:** năm nút có chữ `T P D C H`, `aria-label` là tên đầy đủ; chỉ nút hiện tại có lớp `underline`; mục cha không nút nào có lớp `opacity-30`; chú giải Danh sách: mỗi tên đọc liền đúng nhãn, phần gạch chân đúng chữ chỉ thị. Giữ các test hành vi cũ.
- [ ] **Step 2:** `npm test` → fail.
- [ ] **Step 3: Cài đặt:** chữ `text-sm font-bold`, màu `--st-border` qua lớp `status-<Status>`; giữ vùng bấm, tooltip, hook. Chữ gạch chân trong chú giải là lần xuất hiện đầu tiên của chữ chỉ thị trong nhãn.
- [ ] **Step 4:** `npm test`, `npm run build` → pass.

### Task 3: Tài liệu và kiểm chứng

- [ ] BRD trạng thái, `BRD_myPM.md`, `UI-DESIGN.md` (1.4, 5.0, 5.2 bỏ ngoại lệ dot, 6), `README.md`, `TRACEABILITY.md`, `CHANGE_LOGS.md`.
- [ ] `npm run version:stamp`, `npm test`, `npm run build`.
- [ ] Trình duyệt: bốn view, sáng và tối; đo tương phản chữ trạng thái trên nền dòng thường và dòng Urgent; console không lỗi.
