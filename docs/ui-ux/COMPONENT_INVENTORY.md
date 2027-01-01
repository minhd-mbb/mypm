# Kiểm kê component và design token — MyPM

Ngày lập: 2027-01-01. Đi kèm [UI_UX_AUDIT.md](UI_UX_AUDIT.md). Tài liệu chỉ ghi hiện trạng, không đổi mã.

Thuộc tính và cách gọi chi tiết nằm ở [docs/COMPONENTS.md](../COMPONENTS.md); quy tắc giao diện ở
[UI-DESIGN.md](../../UI-DESIGN.md). File này không chép lại, chỉ ghi: đang có gì, dùng rộng tới đâu, chỗ nào
làm tay hoặc thiếu.

"Số file dùng" đếm số file trong `src/` (không tính test) có import component đó.

## 1. Design token

Nguồn: `src/shared/styles/tokens.css`, ánh xạ sang lớp Tailwind qua `@theme inline` (`bg-surface`, `text-ink`,
`border-line`…).

| Nhóm | Hiện có | Nhận xét |
|---|---|---|
| Màu nền | page, surface, hover, selected, bar, letter, today… | Đủ tên; bậc page/surface rất sát nhau (xem audit DO-02) |
| Màu chữ | primary, secondary, muted, body, inverse, selected | Đạt tương phản AA ở cả 4 theme |
| Màu viền | default, strong, contrast, focus | Không có token riêng cho **viền ô nhập** (UX-002) |
| Hành động | primary, danger, neutral (+ hover) | Đủ |
| Trạng thái | 5 trạng thái × bg/text/border, urgent, error | Dùng thống nhất qua `.status-*`, `.flag-urgent` |
| Khác | lock, màu node mindmap | Đủ cho nhu cầu hiện tại |
| Cấp (Space…Subtask) | **Không có token** | `common.tsx` và `SheetView.tsx` gõ tay màu Tailwind; UI-DESIGN có nhắc token `level-*` nhưng CSS không có |
| Cỡ chữ, khoảng cách, bo góc, đổ bóng, z-index, chuyển động | **Không có token** | Dùng thẳng thang Tailwind, mỗi nơi tự chọn |

**Theme:** `src/shared/theme.ts` có 4 theme: Sáng, Tối, Pastel Brown (`tokyo`, nền tối), Grey Paper (`grey`,
nền sáng). Hai theme sau đè cả biến bảng màu thô của Tailwind vì một số màn hình còn dùng class thô.

**Mức độ dùng lẫn trong mã (đếm bằng script, không tính test):**

| Chỉ số | Số lần / số file |
|---|---|
| Class bảng màu thô (`text-slate-500`, `bg-white`…) | 174 / 23 (GanttView 35, common 20, DetailPanel 20, ListView 18, index.css 18) |
| Chuỗi vòng focus `focus-visible:ring-…ring-offset-surface` chép tay | 39 / 35 |
| Class `.field` | 40 / 17 |
| `<button>` thô | 54 / 38 (so với `<Button>` 86, `<ToolbarButton>` 25) |
| `<select>` thô | 8 / 6 |
| `text-sm` / `text-xs` / `text-[11px]` / `text-[10px]` | 122 / 81 / 24 / 1 |

## 2. Lớp CSS dùng chung (`src/shared/styles/index.css`)

| Lớp | Dùng làm gì | Hiện trạng |
|---|---|---|
| `.field`, `.field-quiet`, `.field-plain-number`, `.date-center` | Ô nhập | `.field` dùng màu thô và vòng focus mờ (UX-003) |
| `.required` | Dấu `*` | Ổn |
| `.btn`, `.icon-btn` | Nút kiểu cũ | **Không còn nơi nào dùng**, có thể xóa |
| `.status-*`, `.flag-urgent` | Màu trạng thái | Tốt, giữ nguyên |
| `.frosted`, `.float-*`, `.notice-blink` | Bề mặt mờ, thông báo | Ổn |
| `.gantt-*`, `.mark-*`, `.row-context`, `.list-filler` | Riêng module Dự án nhưng đặt ở `shared/` | Nên chuyển về module khi dọn |
| `button.toolbar-chip` | Nút của FullCalendar | Có viền và bo góc, khác kiểu nút của ứng dụng |

## 3. Component dùng chung (`src/shared/ui/`)

| Component | Số file dùng | Vai trò | Khoảng trống ghi nhận |
|---|---|---|---|
| `Button` | 43 | Nút chuẩn (primary, ghost, danger, neutral, icon) | Không có dạng liên kết: `UserList.tsx` phải chép lại toàn bộ class cho `<Link>` |
| `Tooltip` | 23 | Gợi ý | Vẫn còn nơi dùng `title=` (UX-004) |
| `EmptyState` | 23 | Rỗng, đang tải, lỗi | Tốt, dùng nhất quán |
| `Dialog` | 19 | Hộp thoại | Tốt |
| `ToolbarButton` | 15 | Nút thanh công cụ 32px | — |
| `Drawer` | 6 | Bảng trượt | Không có vùng chân cố định chuẩn; `DetailPanel`, `CreatePanel` tự làm khác nhau (UX-019) |
| `SaveStatus` | 6 | Trạng thái lưu | — |
| `SegmentedControl` | 6 | Chọn một trong vài | Gantt dùng nhóm `ToolbarButton aria-pressed` cho cùng việc |
| `DateInput` | 5 | Ô ngày (`type="date"` gốc) | Định dạng theo ngôn ngữ trình duyệt (UX-001) |
| `TreeGuides` | 4 | Đường cây | — |
| `ColorSwatches`, `PasswordInput`, `FooterNotice`, `ResizeHandle`, `Tabs` | 3 | — | — |
| `PlusButton`, `Toast` | 2 | — | — |
| `FloatMessages`, `Menu`, `PercentSlider`, `VersionFooter` | 1 | — | `Menu` mới một nơi dùng, còn menu khác (`RowMenu`, `UserMenu`) cần đối chiếu trước khi gộp |
| `icons.tsx`, `themeIcons.ts`, `useReturnFocus.ts` | — | Cửa icon Phosphor, icon theme, trả focus | Icon đã thống nhất một họ |

**Khung (`src/shared/layout/`):** `ModuleFrame` (8 file; sidebar, header, nội dung, thanh dưới trên điện thoại),
`NotFoundPage`. Khung ngoài cùng ở `src/app/`: thanh module 64px (`ModuleSwitcher`), `DisplayControls`,
`UserMenu`, `VersionFooter`.

**Mindmap (`src/shared/mindmap/`):** `MindmapCanvas`, `nodeParts`, `SearchBox`; dùng chung cho Free mindmap và
mindmap dự án.

## 4. Thành phần đang "dùng chung ngầm" trong module Dự án

Module khác đã import qua `src/modules/projects/index.ts`: `StatusPill`, `TypeBadge`, `UrgentFlag`, `ScopeTree`.
Đây là ứng viên rõ nhất để đưa lên `shared/ui/` khi làm `Badge` (không đổi quy tắc nghiệp vụ, chỉ đổi chỗ).

Trong module còn: `StatusIcon`, `StatusLegend` (vừa là bộ lọc), `StatusField`, `TreeRow`, `OutlineTree`,
`PathBar`, `NumberInput`, `DaysInput`, `AddButton`, `UndoBar`, `OccurrenceBadge`, `RecurrenceField`.

## 5. Chỗ làm tay lặp lại

| Mẫu | Các bản hiện có | Gợi ý |
|---|---|---|
| Ô nhập chữ | `.field`; `INPUT` riêng ở `HolidaysPage`, `SheetView`, `LoginPage`; ô đổi tên ở `NoteList` | `TextField` |
| Ô chọn | `<select>` thô ở 6 file, `StatusField` | `Select` |
| Nút icon nhỏ | `ACTION` trong `MapList`, tay nắm, nút khoanh nhánh trong `GanttView`/`ListView` | Thêm cỡ cho `Button variant="icon"` |
| Liên kết dạng nút | `UserList` | Cho `Button` nhận `to`/`asChild` |
| Vòng focus | 39 chỗ chép chuỗi class | Một utility `focus-ring` |
| Chip lọc | 10 chip ở báo cáo hạn, `StatusLegend`, nút "Mở đến" | `FilterChips` (cần thảo luận) |
| Bảng | `ListView`, `SheetView`, `GanttView`, `CheckInGrid`, `RecurringWeek` mỗi bảng một kiểu đầu bảng | Chỉ thống nhất token đầu bảng, **không** gộp thành một `DataTable` ở đợt này |

## 6. Component còn thiếu

- **Đã được duyệt trong UI-DESIGN nhưng chưa dựng:** `Field`, `Badge`/`Tag`, `Toolbar`, `ProgressBar`; sau đó mới
  tới `DataTable`.
- **Đề xuất thêm, cần chủ dự án đồng ý trước (theo AGENTS.md mục 2):** `Select`, `TextField`/`TextArea`,
  `Checkbox`, `FilterChips`, `PageHeader`.
