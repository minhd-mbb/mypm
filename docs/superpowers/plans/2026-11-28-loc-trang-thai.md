# Kế hoạch: lọc theo trạng thái, Urgent và tên database cạnh số phiên bản

**Mục tiêu:** REQ-20261128-29, -30.
**Spec:** [thiết kế](../specs/2026-11-28-loc-trang-thai-design.md).
**Cách làm:** TDD, trong phiên, không subagent, không commit khi chưa được yêu cầu.

## Ràng buộc

- Không thêm thư viện, không đổi API và database.
- Khớp: một trong các trạng thái đã chọn **và** (nếu bật Urgent) chính mục đang Urgent.
- Bộ lọc không lưu xuống trình duyệt. Chữ: `Bỏ lọc`, `Không có mục nào khớp bộ lọc`, `DB: <đích>`.
- Cấp cha không khớp: mờ, không in nghiêng; Gantt, Mindmap viền đứt.

## Điểm dễ sót (phải có test)

1. Đổi bộ lọc sau khi đã đóng nhánh lúc lọc: nhánh mở lại; bỏ lọc thì về cách mở cũ.
2. Gốc phạm vi không khớp nhưng có mục khớp bên trong: vẫn hiện, mờ.
3. Không có mục khớp: có thông báo và nút Bỏ lọc, chú giải còn.
4. Đổi trạng thái làm mục không còn khớp: ẩn ngay.
5. Cha có con Urgent nhưng bản thân không Urgent: không khớp.

## Task 1 — Quy tắc lọc

`domain/filter.ts` và `filter.test.ts`:

```ts
interface StatusFilter { statuses: Status[]; urgent: boolean }
const NO_FILTER: StatusFilter
isFiltering(filter): boolean
toggleStatus(filter, status): StatusFilter
matchesFilter(node: Computed, filter): boolean
filterTree(tree, rootIds, filter): { matched: Set<string>; context: Set<string> } | null  // null: không lọc
```

## Task 2 — Store và cách mở nhánh

`store/ui.ts`: `filter`, `filteredExpanded`, `toggleStatusFilter`, `toggleUrgentFilter`, `clearFilter`,
`setFilteredExpanded`; đổi bộ lọc xóa `filteredExpanded`.

`views/useOutline.ts`: `Row` thêm `expandable`, `context`; trả thêm `childrenOf(id)`, `visibleRoots`,
`isContext(id)`, `empty`.

## Task 3 — Chú giải, Danh sách

`StatusLegend` thành nút lọc (`aria-pressed`) kèm nút **Bỏ lọc**; `components/FilterArea.tsx` phủ thông báo
rỗng lên vùng nội dung; dòng cấp cha mang lớp `row-context`. Test: `ListFilter.test.tsx`.

## Task 4 — Gantt, Lịch, Mindmap

Gantt: lớp `mark-context`. Lịch: lọc sự kiện. Mindmap: thêm chú giải, nút cấp cha viền đứt, canh lại khung
khi đổi bộ lọc. Test: `GanttView.test.tsx`; Lịch và Mindmap kiểm trên trình duyệt.

## Task 5 — Thanh trạng thái

`VersionFooter` thêm `info`; tách `sync/DbTarget.tsx` khỏi `SaveStatus`. Sửa `loading.test.tsx`.

## Task 6 — Kiểm chứng và tài liệu

`npm test`, `npm run build`, trình duyệt (bốn view, sáng, tối, 375px, 1366px); BRD, `UI-DESIGN.md`,
`TRACEABILITY.md`, `CHANGE_LOGS.md`; `npm run version:stamp`.
