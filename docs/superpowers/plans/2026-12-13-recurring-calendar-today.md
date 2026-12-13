# Recurring, Calendar, Today — kế hoạch

**Spec:** [thiết kế](../specs/2026-12-13-recurring-calendar-today-design.md). Thực thi trong phiên, TDD, không commit.

## Task 1: Recurring và Calendar
- `url.ts`: `VIEW_KEYS = ['today','list','calendar','recurring','gantt','kanban','excel','mindmap']` (today thêm ở task 3).
- `views/CalendarView.tsx` → `views/RecurringView.tsx` (đổi test theo); các chỗ `view === 'calendar'` cho việc lặp lại đổi thành `'recurring'`.
- `views/CalendarView.tsx` mới (`tree` đã lock): mục trong phạm vi có `end`, lọc bằng `matchesFilter`; Tháng (FullCalendar) và
  Tuần (`weekWindow(today)` dùng chung với `RecurringWeek`). Sidebar `toTask` cả cho calendar.
- Test: `views/CalendarView.test.tsx`.

## Task 2: Today — database và API
- `today_marks`, migration 0015 (+ down, revoke). `server/today/routes.ts`: GET `{itemIds}`, PUT/DELETE `/:id` → 204;
  mục không thấy hoặc không còn → 409; quá 200 → 409; người chỉ xem cũng được.
- Test: `server/today/routes.db.test.ts`.

## Task 3: Today — giao diện
- `sync/todayApi.ts`, `store/today.ts` (`marked`, `load()`, `toggle(id, on)` lạc quan, lỗi thì trả lại + float message).
- Nút Today ở `DetailPanel`; `views/TodayView.tsx`; cột Today trong `KanbanView` (`allTree` không lock);
  mục đã đánh dấu mở được Chi tiết dù ngoài lock.
- Test: `views/Today.test.tsx`.
