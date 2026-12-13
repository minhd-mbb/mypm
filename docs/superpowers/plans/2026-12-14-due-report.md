# Báo cáo Hạn công việc — kế hoạch

> Thực hiện bằng `superpowers:executing-plans` trong phiên (theo `AGENTS.md`), không dùng subagent. Commit chỉ khi chủ
> dự án yêu cầu.

**Goal:** Trang `/reports/due` liệt kê công việc theo 10 tiêu chí hạn.
**Spec:** [thiết kế](../specs/2026-12-14-due-report-design.md)
**Architecture:** Quy tắc là hàm thuần ở `modules/reports/domain/due.ts`, tính trên cây đã tải; check-in đọc bằng
`useCheckInRows` có sẵn. Không thêm API, migration, thư viện, component dùng chung.

## Global Constraints

- Chỉ Epic, Task, Subtask không có cấp dưới; bỏ Done, Cancelled.
- Ngưỡng: 7 ngày (nguy cơ trễ, lâu không check-in); nguy cơ trễ dưới 50%.
- Tuần Thứ Hai đến Chủ nhật; ngày theo giờ máy.
- Module chỉ dùng module khác qua `index.ts`.

## Review Focus

1. Hôm nay là Chủ nhật: "Tuần này" chỉ còn hôm nay, "Tuần sau" bắt đầu từ ngày mai (test ở Task 1).
2. `?filter=` hoặc `?scope=` lạ: về mặc định, không lỗi (Task 1, 2).
3. Đọc check-in lỗi: chín ô còn lại vẫn dùng được (Task 2).
4. Viewer: ô Lâu không check-in bằng 0 (Task 1).
5. Đang khóa phạm vi: không lọt mục ngoài vùng khóa (Task 2).

---

### Task 1: Quy tắc 10 tiêu chí

**Files:** tạo `src/modules/reports/domain/due.ts`, `due.test.ts`; sửa `projects/domain/dependency.ts` (export
`blockerOf(tree, id): Item | undefined`), `projects/index.ts`.

**Produces:**

```ts
type DueFilter = 'overdue'|'today'|'week'|'next-week'|'late-start'|'no-end'|'at-risk'|'hold'|'blocked'|'stale';
const DUE_FILTERS: { value: DueFilter; label: string }[];
const readFilter: (raw: string | null) => DueFilter;          // lạ → 'overdue'
interface DueRow { node: Computed; path: string; blocker?: string }
function buildDue(input: { tree: Tree; today: string; scopeId: string | null;
  checkedIds: ReadonlySet<string>; canCheckIn: (id: string) => boolean }): Record<DueFilter, DueRow[]>;
```

- [ ] Viết test cho từng tiêu chí, ranh giới ngày, phạm vi, thứ tự; chạy thấy fail
- [ ] Viết `due.ts`; `npx vitest run src/modules/reports/domain` pass

### Task 2: Màn hình và hai tab

**Files:** tạo `reports/views/DueReportView.tsx`, `DueReportView.test.tsx`, `reports/components/ReportTabs.tsx`; sửa
`ReportsModule.tsx` (route `due`, index → `due`), `CheckInReportView.tsx` (thêm `ReportTabs`), `projects/index.ts`.

**Consumes:** `buildDue`, `readFilter`, `DUE_FILTERS`; `useCheckInRows(first, after)` với `first = today - 6`,
`after = today + 1`.

- `ReportTabs({ active: 'due' | 'checkin', scope: string | null })`, dùng `Tabs`, giữ `?scope=`.
- Ô tiêu chí: `ToolbarButton` `aria-pressed`, tên đọc `"<nhãn> <số>"`; danh sách `aria-label="Công việc"`.

- [ ] Viết test: mặc định Quá hạn, chọn ô ghi URL, đổi node, liên kết Chi tiết, tab, rỗng, lỗi check-in; thấy fail
- [ ] Viết màn hình; `npm test` và `npm run build` pass
- [ ] Kiểm trên trình duyệt: máy tính, 375px, sáng và tối
