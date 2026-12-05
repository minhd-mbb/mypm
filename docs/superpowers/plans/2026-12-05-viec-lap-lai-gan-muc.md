# Kế hoạch: việc lặp lại gán theo Space hoặc Project (REQ-20261205-06)

**Spec:** [thiết kế](../specs/2026-12-05-viec-lap-lai-gan-muc-design.md). Thực thi trong phiên, viết test trước; không commit
khi chủ dự án chưa yêu cầu.

## Việc 1: quy tắc, database, API

- `domain/recurrence.ts`: `RecurringTask.itemId: string | null`, `isRecurringTask` kiểm.
- Mới `domain/recurringScope.ts`: `shownIn(task, items, scopeId): boolean`, `defaultAssignee(items, scopeId): string`
  (rỗng là chưa chọn được), `assignableItems(items)`. Test: `recurringScope.test.ts`.
- `server/db/schema.ts`, migration `0012_recurring_item` và `.down.sql`.
- `server/recurring/{routes,store}.ts`: `itemId`, kiểm phạm vi bằng `scopesOf`; lỗi `Không gán được vào mục này.`
- Test database: `recurring/routes.db.test.ts`, `db/schema.db.test.ts`.

## Việc 2: giao diện

- `RecurringPanel`: ô **Gán cho**, thuộc tính `defaultItemId`; Save khóa khi việc mới chưa chọn.
- `CalendarView`, `RecurringWeek` (thuộc tính `scopeId`): lọc bằng `shownIn`.
- `sync/recurringApi.ts`: không gửi `itemId` rỗng; `store/recurring.ts`: so cả `itemId`.
- `DetailPanel`: câu xác nhận xóa Space, Project nói việc lặp lại bị xóa theo.

## Việc 3: kiểm chứng, tài liệu

`npx vitest run --maxWorkers=4`, `npm run test:db`, `npx tsc -p server/tsconfig.json`, `npm run build`; BRD 3.14,
chính sách ghi, UI-DESIGN, traceability, change log, version.
