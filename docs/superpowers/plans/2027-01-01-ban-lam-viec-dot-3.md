# Bàn làm việc, đợt 3 (Hôm nay dạng bảng, hàng bộ lọc) — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Các bước dùng checkbox (`- [ ]`).

**Goal:** Màn Hôm nay thành bảng phẳng với hàng bộ lọc; số của bộ lọc trùng với Báo cáo.

**Architecture:** Quy tắc "việc cuối nhánh còn mở", quá hạn, đến hạn, Hold, lâu chưa check-in chuyển sang
`projects/domain/dueRules.ts`; `useCheckInRows` chuyển sang `projects/store`. Báo cáo import lại từ `projects`.

**Spec:** [thiết kế](../specs/2027-01-01-ban-lam-viec-design.md) mục 7.1, 8, 9.

## Global Constraints

- Không đổi API, database, quyền, cách lưu; không thêm thư viện.
- `?tab=urgent` giữ nguyên; thêm `overdue`, `due`, `hold`, `stale`; giá trị lạ về "Của tôi".
- Bộ lọc không theo node đang chọn trên cây. Kéo, mũi tên đổi thứ tự chỉ ở "Của tôi", trong cùng nhóm đóng/mở.
- Điện thoại (dưới 640px) xếp mỗi dòng thành khối, không cuộn ngang.

## Review Focus

1. Check-in một việc đang ở "Lâu chưa check-in" → rời danh sách và số giảm, không phải tải lại trang.
2. Chưa tải được check-in → số ghi `…` hoặc `?`, các bộ lọc khác vẫn dùng được.
3. Mục cha mở cây rồi kéo đổi thứ tự → cây con đi theo mục cha.
4. Đổi bộ lọc khi khung chi tiết đang gõ dở → hỏi.
5. Người chỉ xem: không có nút Check-in, ô trạng thái khóa, vẫn đánh dấu Hôm nay được.

---

### Task 1: Quy tắc dùng chung

**Files:** Create `projects/domain/dueRules.ts`, `dueRules.test.ts`, `projects/store/useCheckInRows.ts` (chuyển từ
`reports/store`); Modify `projects/index.ts`, `reports/domain/due.ts`, hai view Báo cáo.

**Interfaces (Produces):** `openLeaves(tree, scopeId): { node, path }[]` (đã sắp theo ngày kết thúc rồi tên);
`DUE_RULES: { overdue, today, hold, stale }` là `(node, context) => boolean` với
`context: { today: string; checkedIds: ReadonlySet<string>; canCheckIn: (id: string) => boolean }`; `WARN_DAYS = 7`.

- [ ] Test `dueRules`: việc cuối nhánh cấp Epic trở xuống, chưa đóng; bốn quy tắc. FAIL → viết → PASS; test Báo cáo cũ
  vẫn qua (không sửa).

### Task 2: URL và hàng bộ lọc

**Files:** `projects/url.ts`, `url.test.ts`, `shared/ui/ToolbarButton.tsx`, `toolbar.test.tsx`.

**Interfaces (Produces):** `TODAY_TABS = ['urgent','overdue','due','hold','stale']`, `ProjectQuery.tab?: TodayTab`;
`ToolbarButton` thêm `count?: ReactNode`, `alert?: boolean`.

- [ ] Test: `parseQuery` nhận đủ năm giá trị, lạ thì bỏ; nút có `count` đọc là "Quá hạn 3", `alert` tô `text-danger`.

### Task 3: Bảng Hôm nay

**Files:** `views/TodayView.tsx` (viết lại phần hiển thị, giữ kéo thả), `TodayButton.tsx` (`TodayChip` thành nút icon),
test `Today`, `TodayCard`, `UrgentTab`, `Readability` (đổi vì đổi hành vi), thêm `TodayFilters.test.tsx`.

- [ ] Bảng tên "Việc hôm nay" (các bộ lọc khác: "Việc <tên bộ lọc>"), cột: Công việc, Trạng thái, Bắt đầu, Kết thúc,
  Còn lại, Check-in, Hôm nay. Dòng `tr[data-item]`, ô `[data-start]`, `[data-end]`, `[data-left]`; con là
  `tr[data-sub]`.
- [ ] Số ở bộ lọc bằng `buildDue` của Báo cáo trên cùng dữ liệu (test). Check-in xong thì rời "Lâu chưa check-in".
