# Kế hoạch: Dependency

Thiết kế: `docs/superpowers/specs/2026-12-13-dependency-design.md` (đã duyệt). Thực thi trong phiên, TDD.

1. `domain/dependency.ts`: `successorOf`, `blockedBy`, `linkProblem`, `schedule`, `changeProblem` (trước khi dời),
   `savedProblem` (API, sau khi ghi). `Item.predecessorId`, `PatchFields.predecessorId`.
2. Migration 0017, `writePatches`, đọc `predecessorId`, kiểm trong `applyChanges` (và tạo mục).
3. `store/data.ts`: mọi thao tác ghi đi qua kiểm và dời lịch; `link`, `unlink`; `diff`, `apply`.
4. `components/TreeRow.tsx` (Gantt dùng lại), `OutlineTree.tsx`, `DependencyDialog.tsx`, nút ở Danh sách và Gantt.
5. Mục Kết nối ở Chi tiết; mũi tên ở Gantt.
6. Test toàn bộ, test database, build, xem trên trình duyệt; tài liệu; version stamp.
