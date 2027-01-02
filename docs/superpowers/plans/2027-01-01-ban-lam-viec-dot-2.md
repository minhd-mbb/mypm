# Bàn làm việc, đợt 2 (chi tiết ghim bên phải) — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Các bước dùng checkbox (`- [ ]`).

**Goal:** Màn rộng thì khung chi tiết ghim bên phải, không che và không khóa danh sách; không mất chữ chưa lưu.

**Architecture:** Một chỗ chặn rời đi (`leaveGuard`) cho mọi thao tác điều hướng trong ứng dụng; `SidePanel` tự chọn
ghim (cổng vào ô của `ModuleFrame`) hay `Drawer`; Danh sách ẩn cột bằng container query.

**Tech Stack:** React 19, TypeScript, Tailwind 4, Radix, Vitest. Không thêm thư viện.

**Spec:** [thiết kế](../specs/2027-01-01-ban-lam-viec-design.md) mục 6, 7.2.

## Global Constraints

- Làm trên `main`, không commit, không push. Không đổi API, database, cách lưu, `DateInput`.
- Vùng module từ 920px thì ghim, rộng 320px (384px từ 1280px). Không đo được thì drawer.
- Nút Back của trình duyệt giữ như cũ: đóng, bản nháp còn trong bộ nhớ.
- Chủ dự án yêu cầu làm liền các đợt (thay câu "xem xong mới sang đợt sau" ở mục 10 của thiết kế).

## Review Focus

1. Đang gõ dở rồi bấm dòng khác, node trên cây, tab view, module khác → phải hỏi; "Ở lại" giữ nguyên chỗ.
2. Ctrl+bấm một liên kết (mở tab mới) → không bị chặn.
3. Đang ghim, mở Excel toàn màn hình → chi tiết thành drawer, không bị khuất dưới lớp phủ.
4. Việc lặp lại đang sửa dở, bấm badge khác → không mất chữ âm thầm.
5. `Esc` đóng popover hay hộp thoại trong khung → không đóng luôn khung.

---

### Task 1: Chặn rời đi

**Files:** Create `src/shared/lib/leaveGuard.ts`, `leaveGuard.test.ts`; Modify `modules/projects/routing.ts`,
`ProjectsModule.tsx`, `components/DetailPanel.tsx`, `components/RecurringPanel.tsx`, `views/RecurringView.tsx`,
`app/ModuleSwitcher.tsx`.

**Interfaces (Produces):** `hold(next: () => void): boolean`; `leave(proceed: () => void): void`;
`guardLink(event: MouseEvent, proceed: () => void): void`; `useLeaveGuard(guard: (next: () => void) => boolean): void`.

- [ ] Test: không có guard thì `leave` chạy ngay; guard trả `true` thì chưa chạy, gọi `next` mới chạy; hai guard hỏi lần
  lượt; `guardLink` bỏ qua khi `ctrlKey`/`metaKey`/nút giữa. Chạy, thấy FAIL.
- [ ] Viết `leaveGuard.ts`; `routing.ts` bọc `setScope`, `openCreate`, `openDetail` (cùng mục thì không hỏi);
  tab view và module gọi `guardLink`; `DetailPanel` đăng ký guard đọc bản nháp lúc gọi, bỏ hàm `go` tự hỏi;
  `RecurringPanel` đăng ký guard khi có thay đổi, `RecurringView` mở việc qua `leave`. Chạy, PASS.

### Task 2: `SidePanel`

**Files:** Create `src/shared/ui/SidePanel.tsx`, `SidePanel.test.tsx`, `shared/lib/lastInput.ts`, `shared/lib/fullView.ts`,
`shared/layout/dock.ts`; Modify `ModuleFrame.tsx`, `SheetView.tsx`, `shared/mindmap/MindmapCanvas.tsx`, năm nơi dùng
`Drawer` bên phải.

**Interfaces (Produces):** `SidePanel({ open?, onClose, title, footer?, frosted?, children })` (`open` mặc định `true`);
`DockContext: { slot: HTMLElement | null }`; `useFullView(full: boolean): void`.

- [ ] Test (giả `clientWidth` 1200): khung là `complementary` có tên `title`, không nằm trong `dialog`, nút ngoài vẫn
  bấm được; `Esc` trong khung gọi `onClose`; `Esc` đã bị `preventDefault` thì không; mở bằng bàn phím thì focus vào
  khung, đóng thì trả focus về nút mở; hẹp (clientWidth 800) hoặc đang `useFullView(true)` thì là `dialog`. FAIL → viết → PASS.
- [ ] Test tích hợp (`ProjectsModule`, rộng): gõ tên dở rồi bấm dòng khác / node cây / tab view → hộp "Lưu thay đổi?";
  "Ở lại" giữ mục cũ; "Bỏ" sang mục mới. FAIL → nối nơi dùng → PASS.

### Task 3: Danh sách, dòng đang xem, Check-in

**Files:** `views/ListView.tsx`, `views/TodayView.tsx`, `views/GanttView.tsx`, `components/DetailPanel.tsx`,
`ListColumns.test.tsx`, `DetailPanel.test.tsx`.

- [ ] Test: Tiến độ, Số ngày có `md:@max-[939px]:hidden`; %, Check-In, Bắt đầu có `md:@max-[819px]:hidden`; Chuyển không
  ẩn; bảng `md:min-w-[600px]` và `@min-[940px]:min-w-[940px]`; dòng đang xem có `aria-current="true"`; khung chi tiết
  có nhóm "Check-in" ghi "Lần gần nhất" lấy từ lịch sử, có nút Check-in khi có quyền. FAIL → viết → PASS.
- [ ] Lịch sử check-in đóng khi đổi mục đang xem. Gantt: cột Tên không quá nửa vùng.
