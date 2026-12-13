# Kế hoạch: view Excel, view Kanban, xuất Excel

Spec: `docs/superpowers/specs/2026-12-13-excel-kanban-export-design.md`. Trong phiên, TDD, không commit.

## Review Focus
- Tên bắt đầu bằng `=` xuất ra vẫn là chữ.
- Kanban đang lọc: đổi Rank không đẩy card qua card ẩn.
- Bản nháp còn khi đổi phạm vi, mở bảng chi tiết; mục bị xóa trong lúc nháp thì bỏ qua.
- Dán dữ liệu có ô nhiều dòng trong ngoặc kép.
- Người chỉ xem: không kéo, không sửa được.

## Task
1. `domain/exportSheet.ts` (dựng dữ liệu bảng, thuần), `components/ExportButton.tsx`, gắn vào `ListView`, `GanttView`.
2. `useStatusChanger` (tách từ `useStatusChange`), `views/KanbanView.tsx`, `views/useFlip.ts`, khóa view `kanban`.
3. `domain/edits.ts` (áp một sửa đổi ô), `domain/paste.ts` (đọc khối dán), `store/sheetDraft.ts`,
   `views/SheetView.tsx`, `components/SheetDraftGuard.tsx` (hẹn giờ, hộp rời view), khóa view `excel`.
