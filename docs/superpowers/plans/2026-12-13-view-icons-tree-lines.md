# Kế hoạch: nút view chỉ còn icon, đường kẻ cây

Thiết kế: `docs/superpowers/specs/2026-12-13-view-icons-tree-lines-design.md` (đã duyệt). Thực thi trong phiên, TDD.

1. `shared/lib/treeGuides.ts`: `treeGuides(depths: number[]): { depth: number; rails: boolean[]; last: boolean }[]`.
   `rails[i]` = tổ tiên ở cấp i+1 còn anh em phía dưới (dài `depth - 1`); `last` = dòng là con cuối.
   Test: `treeGuides.test.ts`.
2. `shared/ui/TreeGuides.tsx`: `{ depth, rails, last, open?, onToggle?, label?, offset }`; nút `Mở nhánh`/`Đóng nhánh`.
   Test: `TreeGuides.test.tsx`.
3. `ListView`: thêm cột khoanh sau TT (không có ở Folder mode), dùng `TreeGuides`. `GanttView`: nút khoanh ở mép trái
   khung Tên, rồi `TreeGuides`. `Sidebar`: thay `Toggle` (xóa `Toggle.tsx`).
4. `ProjectsModule`: nút view ở header chỉ icon, `Tooltip side="bottom"`, bỏ `title`.
5. Test toàn bộ, build, xem trên trình duyệt; BRD, TRACEABILITY, COMPONENTS, UI-DESIGN, CHANGE_LOGS, version stamp.
