# Báo cáo check-in theo cây — kế hoạch

> Thực hiện trong phiên bằng `superpowers:executing-plans` (AGENTS.md). Không commit khi chủ dự án chưa yêu cầu.

**Mục tiêu:** lọc báo cáo check-in theo node trên cây, chỉnh mức hiển thị và hình bao quanh số.
**Spec:** [thiết kế](../specs/2026-12-12-checkin-report-tree-design.md). REQ-20261212-01.
**Ràng buộc:** không đổi API, database; không thêm thư viện; `reports` chỉ import `projects` qua `index.ts`.

## Review Focus

- `scope=` là mã không tồn tại hoặc `constructor`: coi như tất cả.
- Đổi kỳ không làm mất node đang chọn; chọn node không làm mất kỳ.
- Chọn node không đọc lại API.
- Node được chọn không có check-in trong kỳ: báo rỗng, cây vẫn dùng được.
- Module Dự án: cây bên trái hoạt động như cũ.

## Task 1: quy tắc trong `domain/report.ts`

- [ ] Test (`report.test.ts`): `buildReport(rows, tree, days, scopeId)` chỉ tính node và cấp dưới, hàng bắt đầu ở
      node (`depth` 0); không chọn hoặc chọn Space/Project thì không có hàng Subtask, Task vẫn cộng Subtask; chọn
      Epic thì có Subtask và mở sẵn; `GridRow.direct[ngày]` đúng khi mục có check-in trực tiếp.
- [ ] Chạy, thấy fail. Cài đặt: tham số `scopeId?: string | null`; `direct: boolean[]`; `isOpen` mặc định `true`.
- [ ] Chạy, pass.

## Task 2: cây dùng lại, màn Báo cáo, hình bao

- [ ] Test (`CheckInReportView.test.tsx`): có `navigation` "Phạm vi dự án", không có nút thêm Space; chọn node thì
      URL có `scope`, ba con số/nhật ký đổi, không đọc lại API, hết lọc; đổi kỳ giữ `scope`; `scope=constructor`
      thì tính tất cả; ô trực tiếp có `data-direct` và `rounded-full` không `border`, ô cộng dồn thì không.
- [ ] Chạy, thấy fail.
- [ ] `projects/components/Sidebar.tsx`: tách `ScopeTree({ tree, scopeId, onPick, action? })`; `Sidebar` gọi lại nó.
      Xuất `ScopeTree` ở `projects/index.ts`.
- [ ] `CheckInReportView.tsx`: đọc `scope` (`Object.hasOwn`), gọi `useProjectTree` một lần, `sidebarResizable`.
- [ ] `CheckInGrid.tsx`: ô trực tiếp hình tròn không viền; ô cộng dồn số trơn.
- [ ] Chạy, pass.

## Task 3: kiểm chứng và tài liệu

- [ ] `npm test`, `npm run version:stamp`, `npm run build`.
- [ ] Kiểm trên trình duyệt bằng trang thử tạm (dữ liệu giả, không API): 1366px sáng/tối, 375px; xóa trang thử.
- [ ] BRD 3.15, `TRACEABILITY.md`, `CHANGE_LOGS.md`.
