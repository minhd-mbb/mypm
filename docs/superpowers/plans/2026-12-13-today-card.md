# Kế hoạch: card Today và tooltip

Spec: [2026-12-13-today-card-design.md](../specs/2026-12-13-today-card-design.md). Mỗi bước viết test trước.

1. `domain/holidays.ts`: `workingDaysLeft(today, end, holidays)`; test trong `domain/holidays.test.ts`.
2. `views/TodayView.tsx`, `components/StatusField.tsx` (`compact`), `store/holidays.ts`: bố cục card, ngày, số ngày còn lại.
3. `views/useShowInList.ts`, `views/ListView.tsx`: icon đi tới dòng ở Danh sách.
4. `ProjectsModule.tsx`: tooltip bên trái.
5. `npm test`, `npm run build`, xem trên trình duyệt; BRD, UI-DESIGN, COMPONENTS, TRACEABILITY, CHANGE_LOGS, version stamp.
