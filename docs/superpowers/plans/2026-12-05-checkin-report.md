# Kế hoạch: báo cáo check-in (REQ-20261205-08)

**Spec:** [thiết kế](../specs/2026-12-05-checkin-report-design.md) (đã duyệt 2026-12-05). Thực thi trong phiên, viết test
trước; không commit khi chủ dự án chưa yêu cầu.

## Việc 1: API đọc theo khoảng ngày

- `projects/domain/checkin.ts`: `REPORT_LIMIT = 1000`, `REPORT_MAX_DAYS = 32`, `CheckInRow = CheckIn & { itemId }`,
  `isCheckInRow`.
- `server/checkin/store.ts`: `range(db, actor, from, to): { rows: CheckInRow[]; truncated }`, mới trước, lọc `scopesOf`.
- `server/checkin/routes.ts`: `GET /range`, `from < to`, tối đa 32 ngày, sai thì 400.
- Test: `routes.test.ts` (đầu vào sai, 401), `routes.db.test.ts` (biên from/to, chỉ của mình, 1000 dòng, mất quyền).

## Việc 2: quy tắc

- `reports/domain/period.ts`: `readPeriod(params, today)`, `periodDays(view, anchor)`, `shiftAnchor`, `periodLabel`.
- `reports/domain/report.ts`: `buildReport(rows, tree, days)` → ba con số, tổng theo ngày, nhóm Space/Project theo
  thứ tự cây, nhật ký; `filterJournal`. Dòng của mục không có trong cây bị bỏ.
- Test cạnh file.

## Việc 3: giao diện

- `projects/sync/checkinApi.ts`: `fetchCheckInRange(from, to)`; `projects/index.ts` xuất hàm này, kiểu, và
  `useProjectTree()` (`store/useProjectTree.ts`).
- `reports/store/useCheckInRows.ts`: tải theo khoảng, bỏ phản hồi cũ, đọc lại khi tab hiện lại.
- `reports/components/CheckInGrid.tsx`, `CheckInJournal.tsx`; `reports/views/CheckInReportView.tsx`;
  `reports/ReportsModule.tsx`, `index.ts`; `app/modules.ts`.
- API giả `src/test/api.ts` thêm `/api/checkins/range`. Test: `reports/views/CheckInReportView.test.tsx`.

**Khác spec:** không cần `reports/sync/`; gọi API nằm cạnh phần check-in ở module Dự án và đi qua `index.ts`.

## Việc 4: kiểm chứng, tài liệu

`npx vitest run --maxWorkers=4`, `npm run test:db`, `npx tsc -p server/tsconfig.json`, `npm run build`, xem trên trình
duyệt; BRD, UI-DESIGN, traceability, change log, version.
