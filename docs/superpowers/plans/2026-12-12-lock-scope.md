# Khóa phạm vi — kế hoạch

> Thực hiện trong phiên bằng `superpowers:executing-plans`. Không commit khi chủ dự án chưa yêu cầu.

**Spec:** [thiết kế](../specs/2026-12-12-lock-scope-design.md). REQ-20261212-02.
**Ràng buộc:** không đổi API, database, không thư viện mới; `reports` chỉ import `projects` qua `index.ts`.

## Review Focus

- Kéo, phím đổi thứ tự trên chính node đang lock: không lỗi, không ghi đè thứ tự của cấp trên.
- Giá trị `lock` lạ trong localStorage: bỏ.
- Dữ liệu chưa tải xong hoặc tải lỗi: không được tự mở khóa.
- Mở chi tiết từ Lịch cho mục ngoài vùng khóa: vẫn mở được.
- Xóa node đang lock: mở khóa, về cấp trên như cũ.

## Task 1: `domain/lock.ts`, store

- [ ] Test `lock.test.ts`: `validLock(items, id)` chỉ nhận Space, Project, Epic đang có; `clampScope(items, lock, wanted)`;
      `lockTree(tree, lock)`: gốc duy nhất là node lock (`parentId` null), `byId` chỉ gồm nhánh đó; không lock thì
      trả nguyên cây.
- [ ] Cài đặt; `store/ui.ts`: `lock`, `setLock`, khôi phục qua `isId`; `store/useLock.ts`: trả id hợp lệ, tự xóa khi
      `loadState === 'ready'` mà node không còn.

## Task 2: giao diện

- [ ] Test `components/Lock.test.tsx` (dựng `ProjectsModule`) và thêm ở `CheckInReportView.test.tsx`: nút lock, thông
      báo, cây còn một nhánh, lock node con, mở khóa, URL ngoài vùng, Lịch cây đầy đủ, Gantt, Mindmap, Danh sách,
      Báo cáo, badge và Thoát, xóa node, localStorage lạ.
- [ ] `ScopeTree` (thêm `full`), `ProjectsModule` (clamp URL, breadcrumb, `lockTree` cho Danh sách, Mindmap),
      `GanttView`, `CheckInReportView`, `LockBadge`, `VersionFooter` (`badge`), `App.tsx`, token `--color-lock`.

## Task 3: kiểm chứng, tài liệu

- [ ] `npm test`, `version:stamp`, `build`; trang thử tạm trên trình duyệt (1366px sáng/tối, 375px), rồi xóa.
- [ ] BRD, `UI-DESIGN.md`, `docs/COMPONENTS.md`, `TRACEABILITY.md`, `CHANGE_LOGS.md`.
