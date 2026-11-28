# Kế hoạch thực hiện — Làm nổi nhánh đang mở ở Danh sách

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Mở nhánh bằng mũi tên thì chỉ nhóm dòng đó hiện thông tin từ cột Trạng thái và có khung.

**Architecture:** Nhánh đang chọn là trạng thái cục bộ của `ListView` (không lưu). Nhóm dòng tính bằng hàm thuần trong `domain/outline.ts`; khung vẽ bằng viền các ô.

**Tech Stack:** React, TypeScript, Tailwind, Vitest, React Testing Library. Không thêm thư viện, component.

**Spec:** [2026-11-28-khung-nhanh-dang-mo-design.md](../specs/2026-11-28-khung-nhanh-dang-mo-design.md)

## Global Constraints

- Nhánh `feat/status-and-urgent`; không commit, push khi chưa được yêu cầu. TDD.
- Viền 1px, màu token `primary`. Chỉ đổi view Danh sách.

## Review Focus

1. Đóng cấp trên rồi mở lại không được tự chọn lại nhánh cũ (Task 1).
2. Đổi phạm vi khi đang có khung → bỏ chọn (Task 1).
3. Nhánh đang chọn là dòng cuối bảng → khung vẫn khép đủ bốn cạnh (Task 1).
4. Điện thoại: cạnh phải của khung nằm ở cột Kết thúc (Task 1, 2).

### Task 1: Chọn nhánh và vẽ khung

**Files:** Modify `modules/projects/domain/outline.ts`, `domain/outline.test.ts`, `views/ListView.tsx`, `views/ListView.test.tsx`, `ProjectsModule.tsx`

**Interfaces — Produces:** `branchRange(rows: readonly { id: string; depth: number; open: boolean }[], id: string | null): { from: number; to: number } | null` — null khi không thấy dòng hoặc dòng đang đóng

- [ ] **Step 1: Test fail:** `branchRange` (giữa bảng, cuối bảng, dòng đóng, không có). `ListView`: mở bằng mũi tên thì dòng ngoài nhóm không còn nút trạng thái, ô ngày, tiến độ; dòng trong nhóm còn đủ; ô đầu và cuối của nhóm có lớp viền `primary`; mũi tên nhánh khác chuyển khung; mũi tên nhánh con thu khung; bấm chỗ trống không chọn và không đổi khung; đóng nhánh chọn (mũi tên và bấm chỗ trống) thì hiện đủ; đóng cấp trên rồi mở lại vẫn hiện đủ; đóng nhánh con giữ khung; "Mở đến" bỏ chọn.
- [ ] **Step 2:** `npm test` → fail.
- [ ] **Step 3: Cài đặt:** `useState` giữ id; nhóm là các dòng từ `from` đến `to`; đóng một id nằm trên đường dẫn của id đang chọn (`pathTo`) thì xóa chọn; `ListView` đặt `key` theo phạm vi trong `ProjectsModule`. Cạnh phải: ô Kết thúc dùng `max-md:`, ô Tiến độ dùng `md:`.
- [ ] **Step 4:** `npm test`, `npm run build` → pass.

### Task 2: Tài liệu và kiểm chứng

- [ ] `BRD_myPM.md` 3.4, `UI-DESIGN.md` mục 8, `TRACEABILITY.md`, `CHANGE_LOGS.md`; `npm run version:stamp`.
- [ ] Trình duyệt: 375px và 1366px, sáng và tối, nhóm có dòng Urgent, console không lỗi.
