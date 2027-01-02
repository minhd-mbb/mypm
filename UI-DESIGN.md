# UI Design — MyPM

**Nguồn tham chiếu duy nhất về thiết kế của ứng dụng.** File này nêu quy tắc cần đạt; phần mã nguồn
chưa đạt được theo dõi trong [TRACEABILITY.md](TRACEABILITY.md).

Mục tiêu: hiện đại, gọn, đọc tốt khi dữ liệu dày, dùng tốt trên máy tính và điện thoại, sáng và tối.

---

## 1. Token

### 1.1. Kiến trúc — một chiều

```text
Giá trị màu (hex)  →  token ngữ nghĩa (CSS variable, :root và :root.dark)  →  Tailwind @theme  →  JSX
                      src/shared/styles/tokens.css                          bg-surface, text-ink…
```

- Giá trị hex **chỉ** xuất hiện ở nơi khai báo token (một file CSS).
- JSX và CSS chỉ dùng token ngữ nghĩa. Không hex gõ tay, không class bảng màu thô (`text-slate-500`).
- Đúng nhóm thuộc tính: chữ dùng `--color-text-*`, nền `--color-bg-*`, viền `--color-border-*`.
- Mỗi token có đủ giá trị sáng và tối.
- Thêm token mới thì cập nhật bảng ở file này trong cùng thay đổi.
- Thư viện bên ngoài (FullCalendar, React Flow) được chỉnh bằng cách trỏ biến của chúng về token.

### 1.2. Nền và viền

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `--color-bg-page` | `#F3F5F9` | `#020617` | Nền trang, thanh công cụ |
| `--color-bg-surface` | `#FFFFFF` | `#0F172A` | Card, bảng, sidebar, header |
| `--color-bg-editor` | `#FDF8E3` | `#172A45` | Vùng gõ nội dung note; theme Tokyo `#1A120E`, Grey `#F4F2E6` |
| `--color-bg-hover` | `#F1F5F9` | `#1E293B` | Hover hàng, mục menu |
| `--color-bg-selected` | `#E0E7FF` | `#312E81` | Mục đang chọn |
| `--color-bg-overlay` | `rgba(2,6,23,.4)` | `rgba(2,6,23,.6)` | Nền mờ sau drawer, modal |
| `--color-border-default` | `#E2E8F0` | `#263449` | Viền card, đường chia |
| `--color-border-strong` | `#CBD5E1` | `#334155` | Viền nút, khung nổi |
| `--color-border-input` (`border-input`) | `#7C8AA0` | `#64748B` | Viền ô nhập, đạt 3:1; Pastel Brown `#9A8272`, Grey `#6E6E6A` |
| `--color-bg-lock`, `--color-text-lock` | `#F97316`, `#0F172A` | như sáng | Badge khóa phạm vi ở thanh trạng thái |
| `--color-border-contrast` | `#94A3B8` | `#475569` | Viền ô, đường nối cây ở bảng số liệu dày (Báo cáo) |
| `--color-border-focus` | `#4F46E5` | `#818CF8` | Vòng focus |

### 1.3. Chữ và hành động

| Token | Sáng | Tối |
|---|---|---|
| `--color-text-primary` | `#0F172A` | `#F1F5F9` |
| `--color-text-body` | `#334155` | `#CBD5E1` |
| `--color-text-secondary` | `#475569` | `#94A3B8` |
| `--color-text-muted` | `#5B6B82` | `#94A3B8` |
| `--color-text-link` | `#4338CA` | `#A5B4FC` |
| `--color-text-selected` | `#312E81` | `#E0E7FF` |
| `--color-text-inverse` | `#FFFFFF` | `#FFFFFF` |
| `--color-bg-primary` | `#4F46E5` | `#4F46E5` |
| `--color-bg-primary-hover` | `#4338CA` | `#4338CA` |
| `--color-bg-danger` | `#B91C1C` | `#B91C1C` |
| `--color-bg-letter` | `#E5E7EB` | `#334155` |

Màu node Free mindmap (viền và chấm chọn màu), token `--color-mind-<màu>-border`, lớp `border-mind-<màu>`, `bg-mind-<màu>`.
Grey Paper dùng bộ sáng, Pastel Brown dùng bộ tối.

| Màu | Sáng | Tối |
|---|---|---|
| red, orange, yellow | `#DC2626`, `#C2410C`, `#A16207` | `#F87171`, `#FB923C`, `#FACC15` |
| green, blue, purple | `#15803D`, `#2563EB`, `#7C3AED` | `#4ADE80`, `#60A5FA`, `#A78BFA` |

### 1.4. Trạng thái

Pill và thanh Gantt dùng chung: nền pastel, chữ tối (chế độ tối thì ngược lại) và
màu viền đậm. Icon trạng thái tô màu viền.

| Trạng thái | Sáng: nền / chữ / viền | Tối: nền / chữ / viền |
|---|---|---|
| To Do (`status-todo`) | `#E5E7EB` / `#4B5563` / `#667080` | `#2B3444` / `#CBD5E1` / `#94A3B8` |
| In Progress (`status-in_progress`) | `#DBEAFE` / `#1E40AF` / `#2563EB` | `#17315F` / `#BFDBFE` / `#60A5FA` |
| Done (`status-done`) | `#DCFCE7` / `#166534` / `#15803D` | `#12432A` / `#BBF7D0` / `#4ADE80` |
| Cancelled (`status-cancelled`) | `#FEF9C3` / `#713F12` / `#A16207` | `#4A3F0B` / `#FEF08A` / `#CA8A04` |
| Hold (`status-pending`) | `#EDE9FE` / `#5B21B6` / `#7C3AED` | `#382564` / `#DDD6FE` / `#A78BFA` |
| Cờ Urgent (`flag-urgent`) | `#FCE7F3` / `#9D174D` / `#DB2777` | `#5B1638` / `#FBCFE8` / `#F472B6` |
| Nền dòng Urgent (`flag-urgent-tint`) | `#FDF2F8` | `#2A1228` |

Tên token: `--color-<tên>-bg`, `--color-<tên>-text`, `--color-<tên>-border`. Trong mã, đặt lớp
`.status-<trạng thái>` hoặc `.flag-urgent` rồi dùng `--st-bg`, `--st-text`, `--st-border`.

Float message dùng thêm: Cảnh báo (`status-warning`) `#FEF3C7` / `#92400E`, tối `#78350F` / `#FDE68A`; Lỗi
(`status-error`) `#FEE2E2` / `#991B1B`, tối `#7F1D1D` / `#FECACA`. Viền và icon dùng màu chữ.

### 1.5. Cấp phân cấp

| Cấp (`level-*`) | Nền sáng / chữ | Nền tối / chữ |
|---|---|---|
| Space | `#EDE9FE` / `#5B21B6` | `#4C1D95` / `#DDD6FE` |
| Project | `#E0F2FE` / `#075985` | `#0C4A6E` / `#BAE6FD` |
| Epic | `#FAE8FF` / `#86198F` | `#701A75` / `#F5D0FE` |
| Task | `#FEF3C7` / `#92400E` | `#78350F` / `#FDE68A` |
| Subtask | `#E2E8F0` / `#334155` | `#334155` / `#E2E8F0` |

Các cặp chữ/nền nêu trên được chọn để đạt WCAG AA (4,5:1). Đổi màu thì đo lại.

## 2. Chữ

Font: font hệ thống (`system-ui`, hiển thị tốt tiếng Việt, không phải tải). Muốn dùng font riêng
phải có giấy phép mở, đủ dấu tiếng Việt và được đồng ý.

| Kiểu | Cỡ / cao dòng | Độ đậm | Dùng cho |
|---|---|---|---|
| Tiêu đề trang | 20 / 28 | 700 | Tên màn hình |
| Tiêu đề mục | 16 / 24 | 600 | Card, panel |
| Nội dung | 14 / 20 | 400 | Mặc định |
| Nội dung nhấn | 14 / 20 | 500–600 | Mục cha, nút |
| Chú thích | 12 / 16 | 500 | Nhãn, meta |
| Nhỏ nhất | 11 / 16 | 600 | Chỉ: badge, chip trạng thái, header bảng, chữ trên thanh lịch và Gantt, nhãn thanh điều hướng dưới, dòng phiên bản |

- Sàn cho chữ thường là **12px**; **không có gì dưới 11px**.
- Ô nhập liệu trên điện thoại dùng 16px để trình duyệt không tự phóng to.
- Cột số và ngày dùng `tabular-nums`.
- Ngày hiển thị `dd/MM/yyyy` (rút gọn `dd/MM`).
- Nhãn viết hoa chữ cái đầu câu (sentence case); không viết hoa toàn bộ, trừ badge cấp, tiêu đề cột và ô nhập mã
  (viết hoa bằng CSS, nội dung giữ nguyên). Test `guardrails.test.ts` giữ danh sách chỗ được phép.

## 3. Khoảng cách, hình khối, bề mặt

- Bội số 4px.

| Thành phần | Bo góc |
|---|---|
| Card, panel | 12px |
| Input, nút, mục điều hướng, thanh Gantt | 8px |
| Mục menu, chip trạng thái, mục trong rãnh chọn | 6px |
| Badge, số đếm, thanh lịch | 4px |
| Avatar, chấm màu, tay nắm, dấu `+`/`−` của cây, thanh tiến độ, mốc trên lịch và Gantt | tròn |

- Card dùng viền 1px, **không đổ bóng**. Bóng chỉ cho popover, dropdown, drawer, modal.
- Chuyển động 150–200ms; tôn trọng `prefers-reduced-motion`, trừ float message và mở, đóng nhánh Mindmap (luôn chạy, kể cả khi máy bật giảm chuyển động). Ngoại lệ thời lượng: float message trượt vào, ra 290ms (0,7 lần
  tốc độ chuẩn).

### 3.1. Frosted blur

Bề mặt nổi cần hiệu ứng kính mờ thì truyền thuộc tính `frosted` (số 0–100 là độ đục của lớp nền theo theme, mặc
định 30), không tự viết `backdrop-filter`. Phần dưới nhòe 16px. Mặc định tắt trừ float message. Ở mức 30, chữ không
đạt AA khi phía sau là mảng đen hoặc trắng lớn trái với theme: nơi đó tăng số.

## 4. Icon

Chỉ dùng **Phosphor** ([phosphoricons.com](https://phosphoricons.com), `@phosphor-icons/react`).

- Import từ `src/shared/ui/icons.tsx` (không import thẳng thư viện); cần icon mới thì thêm một dòng ở đó. Tên trong
  bảng dưới là tên trong file đó.
- Nét mặc định (regular); mục đang chọn phân biệt bằng nền và chữ, không đổi độ đậm icon.
- Cỡ 14–16px (trong nút có chữ) và 20px (nút icon, điều hướng).
- Icon trong nút có chữ đứng **bên phải** chữ.
- Nút chỉ có icon phải có `aria-label` và tooltip.

| Ý nghĩa | Icon |
|---|---|
| Module Dự án / Báo cáo / Cài đặt | `FolderKanban` / `ChartColumn` / `Settings` |
| Module Notes, note, menu `⋯` | `Notebook`, `FileText`, `MoreHorizontal` |
| Định dạng khi soạn note | `Undo`, `Redo`, `Bold`, `Italic`, `Underline`, `Strikethrough`, `ListBullets`, `ListNumbers`, `ListChecks`, `Quotes`, `Code`, `LinkSimple`, `Minus`, `Table` |
| Kỳ trước / kỳ sau (báo cáo) | `ChevronLeft` / `ChevronRight` |
| Danh sách / Lịch / Gantt / Mindmap | `ListTree` / `CalendarDays` / `ChartGantt` / `Network` |
| Kanban / Excel / Xuất Excel | `SquareKanban` / `Table` / `Download` |
| Ngày lễ | `CalendarHeart` |
| Today | `Sun` |
| Recurring | `Repeat` |
| Ẩn / hiện cây thư mục | `PanelLeftClose` / `PanelLeftOpen` |
| To Do / In Progress / Done | `Circle` / `CircleDashed` / `CircleCheck` |
| Cancelled / Hold / Urgent | `CircleX` / `CirclePause` / `Flame` |
| Mở, đóng nhánh cây (cây trái, Danh sách, Gantt) | Dấu `+`/`−` của `TreeGuides` |
| Khoanh nhánh (Danh sách) | `SquareDashed` |
| Khóa, mở khóa phạm vi (cây bên trái) | `Lock` / `LockOpen` |
| Mở chi tiết từ node Mindmap | `Pencil` |
| Tay nắm đổi thứ tự | `GripVertical` |
| Check-in chưa có / đã có hôm nay / lịch sử | `Check` / `CircleCheckBig` / `ScrollText` |
| Lần xuất hiện đã làm / bỏ lỡ (badge Lịch) | `CircleCheck` / `CircleAlert` |
| Menu, đóng | `Menu`, `X` |
| Sáng, tối, Pastel Brown, Grey Paper | `Sun`, `Moon`, `Coffee`, `Newspaper` |
| Phóng to, thu nhỏ, toàn màn hình | `ZoomIn`, `ZoomOut`, `FullscreenEnter`, `FullscreenExit` |
| Đặt lại | `RotateCcw` |
| Dependency, đảo thứ tự | `Dependency`, `Swap` |
| Đang tải, lỗi, rỗng | `LoaderCircle`, `CircleAlert`, `Inbox` |

## 5. Thành phần

### 5.0. Bộ component dùng chung

Ưu tiên **dựng sẵn và tái sử dụng**. Một component phục vụ nhiều nhu cầu qua tham số (ví dụ hộp
thoại có 1, 2 hoặc 3 nút theo tham số truyền vào). Màn hình không tự dựng lại bản thô.

**Khi cần giao diện:**

1. Dùng component trong danh mục.
2. Thiếu tùy chọn: đề xuất thêm tham số cho component đó.
3. Chưa có component phù hợp: **dừng, thảo luận với chủ dự án trước khi dựng**.

**Nội dung đề xuất khi thảo luận:** nhu cầu và nơi dùng đầu tiên; vì sao component hiện có không đáp
ứng; tên và danh sách tham số, giá trị mặc định; các tùy chọn chuẩn bị cho tình huống sau (làm ngay
hay để sau); trạng thái (đang tải, rỗng, lỗi, vô hiệu), điện thoại, bàn phím; thư viện cần thêm nếu có.

Sau khi được đồng ý và dựng xong, cập nhật danh mục dưới đây trong cùng thay đổi.

**Thư viện nền:** hộp thoại, drawer, menu, tooltip và thành phần cần xử lý focus dựng trên
**Radix UI** (không kèm giao diện). Chỉ tự viết khi thư viện chuẩn chưa hỗ trợ.

**Đã có** (`src/shared/ui/`; thuộc tính đầy đủ và cách gọi: [docs/COMPONENTS.md](docs/COMPONENTS.md)):

| Component | Tùy chọn |
|---|---|
| `Button` | `variant` 6 loại, `size` sm/md/lg, `icon` (bên phải chữ), `loading` |
| `Dialog` | `actions` 1–3 nút, `size`, `dismissible`, nội dung tùy ý |
| `Drawer` | `side` trái/phải, `footer` |
| `SidePanel` | `open`, `onClose`, `title`, `footer`; khung chi tiết bên phải, tự chọn ghim hoặc `Drawer` theo bề rộng vùng module; `Esc`, trả focus |
| `EmptyState` | `tone` rỗng/đang tải/lỗi, `action` |
| `PasswordInput` | `size` md/lg; nút con mắt nằm trong ô; dùng cho mọi ô mật khẩu |
| `DateInput` | `allowEmpty` (ô rỗng hợp lệ, dùng cho ngày không bắt buộc); chỉ lưu giá trị hợp lệ; bấm vào ô là mở lịch; chọn trong lịch lưu ngay, gõ tay lưu khi Enter hoặc rời ô, Esc bỏ |
| `Toggle` | Mở, đóng nhánh |
| `ResizeHandle` | `label`, `value`, `min`, `max`, `step`, `resetValue`, `onChange`; mép phân tách dọc kéo chuột hoặc phím (mũi tên, Home, End), bấm đúp về `resetValue`; nhớ độ rộng bằng `createStoredWidth` (`shared/lib/`) |
| `PercentSlider` | `value`, `label`, `onCommit`; giá trị % trong ô có viền (để nhận ra là bấm được) mở thanh trượt (Radix Popover) có chốt bước 10; chọn chốt, thả chuột hoặc Enter thì lưu, Esc hoặc bấm ra ngoài thì bỏ |
| `Tabs` | `label`, `items`, `onSelect`, `bare`; hàng tab bằng liên kết, mỗi tab một URL |
| `SegmentedControl` | `label`, `value`, `options`, `onChange`; chọn một trong vài chế độ (radio), vẽ thành rãnh |
| `ToolbarTrack` | `label`; rãnh cho một nhóm `ToolbarButton` bật tắt (Mở đến, zoom Gantt), nút vẫn là `aria-pressed` |
| `ToolbarButton` | `icon`, `tone`, `loading`, `aria-pressed`, `count`, `alert` (số đỏ, cho hàng lọc); nút của thanh công cụ, cao 32px, bo 8px. Mọi nút hai bên thanh công cụ dùng nút này (bộ chọn chế độ dùng `SegmentedControl variant="toolbar"`, nút của lưới lịch dùng lớp `toolbar-chip`) |
| `FooterNotice` | **Chỉ cho xác nhận đã lưu**, ở thanh trạng thái (`useNotice().show`), nhấp nháy 2 lần, tự ẩn sau 3 giây |
| `FloatMessages` | Float message (`floatMessage.show`): mọi thông báo ngắn khác, `timeout: 5`; 3 vị trí, 4 kiểu nhấn, nền frosted |
| `Toast` | `message`, `action`, `duration` (10 giây), `onClose`; Radix Toast, F8 để tới |
| `VersionFooter` | Thanh trạng thái: `info`, số phiên bản và `action` (không bị cắt khi hẹp) bên trái; `notice` rồi `status` bên phải, `status` không bị cắt trước |
| `Tooltip` | `content`, `side`; hiện ngay khi trỏ hoặc focus; Radix Tooltip |

Khung bố cục (`src/shared/layout/`): `ModuleFrame` (`sidebarResizable`: thanh bên kéo được từ 160 đến 256px, nhớ độ
rộng; module Dự án và Notes bật, Notes có khoảng riêng 200–480px qua `sidebarSize`; chừa chỗ ghim `SidePanel` bên phải), `NotFoundPage`.

**Lớp bổ sung** (`shared/styles/index.css`, theo `styles/uiux-additions.css`): `ui-field` (ô nhập, viền khi trỏ dùng
`--ui-field-border-hover`, khai theo từng theme), `ui-focus-ring` (vòng focus bằng `outline`), `ui-reading-content`
(khối đọc canh giữa, đổi bề rộng bằng `--ui-reading-width`), `ui-truncate`. Đang dùng ở Notes.

**Notes:** một cây folder kèm note trên thanh bên; tên note tối đa 2 dòng, ngày giờ ở dòng dưới. Trình soạn là
một "trang giấy" (`bg-editor`, viền) canh giữa trên nền trang, rộng tối đa 72rem gồm cột số dòng; chữ tối đa 52rem.
Thanh định dạng chia nhóm bằng vạch `line-strong`, vạch không hiện ở đầu hàng.

Cấp ứng dụng (`src/app/auth/`, không dùng lại ở module): `AuthGate`, `LoginPage`, `UserMenu` (`layout` rail/list: avatar chữ cái đầu,
Đổi mật khẩu, Đăng xuất), `ChangePasswordDialog`, `ReloginDialog`.

Riêng module Dự án: `TypeBadge`, `StatusIcon`, `StatusPill`, `UrgentFlag`, `StatusField`,
`StatusLetters`, `StatusLegend`, `UndoToast`, `UndoBar` (đổi trạng thái cả nhánh,
co giãn ngày), `NumberInput` (số nguyên trong khoảng `min`–`max`: số ngày, %; lưu khi Enter hoặc rời ô, Esc bỏ, lăn chuột thì rời ô), `AddButton` (nút + trên mục: hiện khi trỏ
hoặc focus, cảm ứng luôn hiện), `CreatePanel` (bảng thêm mới), `OpenToButtons`, `MindCard` (node Mindmap, sửa tên tại chỗ), `NodeSearch` (ô tìm node), `DaysInput` (ô Số ngày kèm thanh trượt 0–30 nổi khi bấm vào ô),
`SaveStatus` (trạng thái lưu; lỗi dùng màu `danger`, đọc bằng trình đọc màn hình; số giây đếm ngược
không được đọc liên tục), `DbTarget` (tên database), `FilterArea` (phủ thông báo khi không mục nào
khớp bộ lọc), `ReorderHandle` (tay nắm đổi thứ tự: kéo chuột hoặc mũi tên lên, xuống; có `aria-label`, tooltip, ẩn trên cảm ứng; logic kéo ở hook `useReorder`), `CheckInCell` (nút ô cột Check-In, đổi hình icon khi đã check-in), `DaysLeft` (số ngày làm việc còn lại bằng chữ), `CheckInPopup` (Radix Popover: ô ghi chú, check-in, lịch sử, đóng), `CheckInHistory` (`SidePanel`: bảng ngày giờ và ghi chú, xóa từng dòng), `OccurrenceBadge` (badge viết tắt một lần xuất hiện của việc lặp lại), `RecurringWeek` (lưới tuần), `RecurringPanel` (`SidePanel`: tạo, sửa, xóa việc lặp lại, ô **Gán cho** Space/Project, đánh dấu từng lần), `RecurrenceField` (nhập luật lặp và chọn cùng ngày hay theo thứ). Module Báo cáo: `CheckInGrid` (bảng cây công việc × ngày: mở sẵn tới Task, nút đóng mở từng nhánh, mỗi cấp lùi 2 ký tự có đường chấm nối cha con; đầu bảng nền `neutral`, viền `line-contrast`; cột tên đứng yên, cuộn ngang, ô có số là nút lọc, ngày hôm nay viền `primary`), `CheckInJournal` (nhật ký theo ngày, nhãn đang lọc và nút Bỏ lọc).

**Chú giải trạng thái là bộ lọc:** mỗi badge xoay vòng 3 chế độ (`data-mode`): bỏ → lọc có (viền
`primary`, nền `selected`) → loại trừ (icon `Ban`, viền đứt `danger`, chữ gạch ngang, tên đọc "Loại trừ …"); nút Bỏ lọc (`RotateCcw`) đứng cạnh, vô hiệu khi chưa lọc. Cấp cha không
khớp: chữ `text-muted` (không in nghiêng); thanh Gantt mờ 45%, nút Mindmap viền đứt. Mục khớp không bị làm
mờ dù đã Cancelled.

Thông báo có thể phát sinh khi bảng trượt hoặc hộp thoại đang mở: Toast nằm ngoài không dùng được bằng
bàn phím (bảng giữ focus, Esc đóng Toast trước). Đặt thông báo trong bảng, như `UndoBar`.

**Theo quyền:** thao tác không có quyền thì ẩn (nút thêm, xóa, tay kéo) hoặc khóa (ô trong bảng chi tiết, kèm câu
“Bạn chỉ có quyền xem mục này.”). Chưa được gán Space hay Project thì màn hình rỗng kèm hướng dẫn liên hệ quản trị.

Dùng chung cho menu và tự lưu (2026-12-15): `Menu` (thả xuống; dùng ở menu `⋯`), `SaveStatus`.

**Đã được đồng ý, chưa dựng:** `Field`, `Badge`/`Tag`,
`Toolbar`, `ProgressBar`. **Để sau:** `DataTable`.

### 5.1. Nút

| Loại | Dùng cho |
|---|---|
| `primary` | Hành động chính, **tối đa một** trên mỗi toolbar hoặc footer |
| `outline` | Mặc định cho nút thường: nền `surface`, viền `border-strong` |
| `ghost` | Hành động phụ, trong danh sách |
| `danger` | Phá hủy; tách riêng, trong menu đặt cuối sau đường chia |
| `icon` | Nút vuông bo 8px chỉ có icon |

- **Kiểu chung:** bo 8px, chữ thường đầu câu, đậm 600, icon bên phải. Áp dụng cho cả nút dựng tay. Nút đang bật
  (`aria-pressed`) có viền `primary` và nền `selected`, không chỉ đổi nền.
- **Rãnh chọn** (`ToolbarTrack`, `SegmentedControl`): khung nền `hover`, mục đang chọn nền `surface` có bóng nhẹ, mục
  khác chữ `secondary`.
- Ô chọn (`select.field`) bo 8px, có viền; chip chọn trạng thái (`StatusField`) bo 6px. Ô nhập chữ, số, ngày giữ cỡ
  thường, bo góc.
- Cao 28px trong dòng bảng, 32px (toolbar), 40px (form). Trên cảm ứng vùng chạm tối thiểu 44×44px.
- Không ghi loại thì là `outline`, không phải `primary`.
- Nút phụ bên trái, nút chính bên phải.
- Dùng `min-height`, không `height` cứng, để nhãn không bị cắt.
- Focus: vòng đặc 2px `--color-border-focus`, cách điều khiển 1px bằng màu nền (`focus-visible:ring-2 ring-offset-1 ring-focus ring-offset-surface`). Không dùng vòng mờ: vòng mờ 40% chỉ đạt khoảng 1,9:1, dưới ngưỡng 3:1. Ô nhập (`.field`) dùng viền `border-input`; khi focus đổi sang viền `focus` và có cùng vòng này.

### 5.2. Trạng thái, badge, tag

- Trạng thái **không bao giờ chỉ truyền đạt bằng màu**.
- Cột Trạng thái của Danh sách dùng chữ chỉ thị **T, P, D, C, H** (To Do, In Progress, Done,
  Cancelled, Hold) chữ thường, không đậm, mang màu viền; trạng thái hiện tại có
  nền `--color-bg-letter`, chữ dùng màu `-text`; chữ bấm được đang trỏ vào có nền màu viền của trạng thái, chữ màu
  `--color-bg-surface` để tương phản đạt AA. Mọi chữ đậm như nhau, kể cả chữ bị
  khóa ở mục cha. Tên đầy đủ có ở tooltip. Hàng chú giải trạng thái giống nhau ở Danh sách, Gantt, Mindmap (pill); Lịch dùng chú giải riêng `OccurrenceLegend` (cùng dáng, màu và icon với badge, không có nút).
- Ở danh sách, card, chi tiết: **chip bo 6px gồm icon + nhãn chữ thường**. Cột Trạng thái của Danh sách dùng chip
  `StatusPill` (đậm khi mục cuối nhánh đang In Progress, Pending hoặc Gấp), cạnh cột Chuyển.
- Ở chỗ hẹp (thanh Gantt, nút mindmap, danh sách trên điện thoại): icon trạng thái theo mục 4,
  kèm chú giải trên view và nhãn cho trình đọc màn hình.
- **Badge** là phân loại cấp của bản ghi: bo 4px. **Tag** là nhãn lọc: bo tròn, có viền.
- **Việc Urgent chưa xong phải nổi nhất:** dòng và thẻ có nền `flag-urgent-tint`, vạch hồng bên trái
  và nhãn Urgent (chỗ hẹp: icon lửa); thanh Gantt có viền hồng. Mục cha hiện số mục
  cấp dưới đang Urgent.
- **Done hiện như bình thường**, riêng tên trong Danh sách gạch giữa (màu chữ thường). Chỉ **Cancelled lùi xuống nền:** chữ `text-muted` gạch ngang, không giảm
  opacity của chữ; thanh Gantt mờ 55%.

### 5.3. Bảng

- Header dính trên, 11px/600, màu chữ phụ, sentence case. Danh sách, Hôm nay, Báo cáo, Người dùng, Ngày lễ: viết hoa toàn bộ, không xuống dòng.
- Hàng ngăn bằng đường 1px; hover đổi nền.
- Cột định danh dính trái khi bảng cuộn ngang.
- Cột số căn phải. Danh sách: cột Chuyển, Bắt đầu, Kết thúc, Số ngày căn giữa.
- Dòng (hoặc card, ô) của mục đang xem trong `SidePanel`: nền `selected` 25% và vạch `primary` 3px ở mép trái; card viền `primary`. Nền `selected` đặc làm chữ phụ và chữ trạng thái dưới 4,5:1.

### 5.4. Drawer và modal

- Chi tiết mục mở bằng `SidePanel`: vùng module rộng từ 920px thì ghim cạnh nội dung (320px; từ 1280px là 384px), hẹp hơn hoặc view đang toàn màn hình thì là drawer; điện thoại chiếm toàn màn hình.
- Drawer: đóng được bằng nút, phím Esc và bấm nền mờ; giữ focus trong drawer, trả focus khi đóng.
- Khung ghim: không nền mờ, không giữ focus; mở bằng bàn phím thì focus vào khung, `Esc` khi focus đang trong khung thì đóng và trả focus. Mỗi lúc một nội dung.
- Có chữ chưa lưu mà thao tác trong ứng dụng làm đổi hoặc đóng khung: hỏi **Lưu thay đổi?** (`useLeaveGuard`, `shared/lib/leaveGuard.ts`). Nút Back của trình duyệt đóng khung, bản nháp còn trong bộ nhớ.
- Xác nhận hành động phá hủy bằng modal của ứng dụng, không dùng `window.confirm`.

### 5.5. Trạng thái màn hình

Mỗi view có đủ: đang tải, rỗng (kèm gợi ý việc làm tiếp), lỗi (kèm cách thử lại).

## 6. Chống tràn chữ

| Tình huống | Cách làm |
|---|---|
| Chữ dài trong ô, thanh, nút | `max-width` hoặc `min-width: 0` + ellipsis + tooltip |
| Bộ lọc, ô chọn | Co được, có `max-width` |
| Lưới nhiều ô | `repeat(auto-fit, minmax(…, 1fr))`, xuống hàng thay vì nén |
| Chữ trong SVG | Cắt ở tầng dữ liệu |

- `nowrap` một mình không cắt gì; luôn đi kèm giới hạn chiều rộng.
- Tooltip dùng component `Tooltip` (nổi trên cùng, lật khi hết chỗ). Chữ bị cắt: chỉ hiện khi thật sự
  bị cắt. Nút chỉ có hình hoặc một chữ, như chữ trạng thái: luôn hiện tên. Không dùng thuộc tính `title`,
  trừ nơi chỉ để lộ tên bị cắt (`title={name}`) và rãnh Gantt.
- Trên cảm ứng không có hover: thông tin bị cắt phải xem được ở màn hình chi tiết.
- Tên công việc trong card và ô lịch: tối đa 2 dòng (`line-clamp-2`), không cắt một dòng khi còn thể xuống hàng.
- Màn thấp (cao tối đa 500px, ví dụ phóng to 200%): thanh công cụ của view dùng `ui-view-toolbar`, thu thành một
  hàng cuộn ngang.

## 7. Bố cục, điều hướng, responsive

```text
┌──────┬────────────┬──────────────────────────────┬─────────────┐
│ Cột  │ Sidebar    │ Header                       │             │
│module│ của module ├──────────────────────────────┤ SidePanel   │
│      │            │ Nội dung                     │ (khi ghim)  │
├──────┴────────────┴──────────────────────────────┴─────────────┤
│ Dòng phiên bản                                                 │
└────────────────────────────────────────────────────────────────┘
```

- URL: `/<module>/<chức năng>`; tải lại trang hoặc chia sẻ liên kết mở đúng màn hình.
- Mọi màn hình dùng `ModuleFrame`, trừ trang đăng nhập (`LoginPage`, không có thanh module).
- Cột module chỉ có icon, mỗi mục có `aria-label` và `Tooltip` bên phải; avatar tài khoản (`UserMenu`) ở đáy
- Đầu trang view Dự án có một nút chính **Thêm {cấp con}** (`HeaderAddButton`); cây bên trái ghi số việc đang mở ở cuối dòng (bằng 0 thì không ghi).
  cột. Menu trượt hiện icon kèm chữ.
- Logo ứng dụng và icon trên tab trình duyệt dùng chung ảnh `public/apps.png` (chủ dự án cung cấp).
- Ô bắt buộc: nhãn có lớp `required` (dấu `*`) và ô nhập có `aria-required`.
- Bảng chi tiết: thanh trên và thanh dưới nền `bar` (xám nhạt), phần nội dung nền `surface`. Thanh dưới có
  **Lưu** (`primary`) và **Hoàn lại** (`outline`) bên trái, **Xóa** (`danger`) bên phải: cùng cỡ, rộng 96px,
  đều có icon, chỉ khác màu.
- Tên view của Dự án là tab chữ (`Tabs`) ở đầu trang; đầu trang hẹp hơn 900px thì tab xuống dòng riêng và cuộn
  ngang, không bao giờ trở lại chỉ icon. Dưới 640px dùng thanh dưới gồm icon kèm chữ.
- **Nhãn hiển thị tiếng Việt** (chốt 2027-01-01): Hôm nay (trước là Today), Gấp (Urgent), Lịch (Calendar), Lặp lại
  (Recurring), Lưu (Save), Hoàn lại (Reset), Người phụ trách (Assignee). Giữ tên trạng thái, Gantt, Kanban, Excel,
  Mindmap, Folder mode, Dependency, Check-in. Tên trong mã, URL, database, cột file Excel xuất ra không đổi.
- Màn hình hẹp: cột module và sidebar gộp vào menu trượt; thanh dưới dành cho chức năng của module.


| Khổ | Bố cục |
|---|---|
| Dưới 640px | Điều hướng view ở thanh dưới; sidebar là drawer; bảng rút gọn cột |
| Từ 640px | Chuyển view ở header, chỉ icon, `Tooltip` bên trái hiện ngay tên view (để con trỏ không che) |
| 768–1023px | Bảng đủ cột, cuộn ngang trong khung; sidebar là drawer |
| Từ 1024px | Sidebar cố định |

- Trang không cuộn ngang; chỉ khung bảng, Gantt, lịch, mindmap được cuộn bên trong.
- Chừa vùng an toàn (`env(safe-area-inset-*)`) cho thanh dưới.
- Không có chức năng nào chỉ dùng được bằng hover.
- Chức năng mới phải kiểm ở 375px và 1366px.

## 8. Kéo thả và các view

Quy tắc chung:

- Con trỏ cho biết kéo được; trong lúc kéo xem trước kết quả; Esc hủy.
- Thả vào chỗ không hợp lệ thì trả về vị trí cũ.
- Phân biệt bấm (mở chi tiết) và kéo.
- Trên cảm ứng, ưu tiên cuộn mượt; thao tác kéo không được cản cuộn trang.
- Mọi thay đổi làm được bằng kéo phải làm được bằng form trong chi tiết (bàn phím).

| View | Quy tắc riêng |
|---|---|
| Danh sách | Tiêu đề cột sort là nút, đang sort có mũi tên `ArrowUp`/`ArrowDown` (`aria-sort`). Vùng bảng hẹp thì ẩn cột: dưới 940px ẩn Tiến độ, Số ngày; dưới 820px ẩn thêm %, Check-In, Bắt đầu (không ẩn Chuyển). Cây vẽ bằng `TreeGuides` (đường chấm, dấu `+`/`−`). Nút `SquareDashed` ở cột riêng sau cột TT (`aria-pressed`, tooltip) khoanh nhánh: nhóm dòng có khung 1px `primary`, dòng ngoài nhóm để trống từ cột Trạng thái; cột TT trước cột Công việc; bấm chỗ trống ở cột Công việc để mở, đóng nhánh; thụt lề theo cấp; mục cha in đậm; giá trị cộng dồn hiển thị dạng chỉ đọc; ô ngày và Số ngày dùng class `field-quiet`; ô ngày thêm `date-center`, rộng vừa đủ ngày và icon lịch; Số ngày dùng `DaysInput`; % mục cuối nhánh dùng `PercentSlider`; cột Tiến độ chỉ có thanh (`progressbar`); dòng cao tối thiểu 40px (cảm ứng 56px), phần trống dưới bảng kẻ ngang cùng nhịp; từ 768px tên xuống dòng, bảng rộng tối thiểu 600px (cảm ứng 712px), cột ngày rộng 108px, hẹp hơn 1000px thì ẩn nhãn cấp để tên còn chỗ; dưới 1536px cờ Urgent của mục chỉ là icon; dùng chuột thì nút + nổi trên mép ô Công việc; tay nắm `ReorderHandle` nổi ở mép trái ô TT, hiện khi trỏ hoặc focus, dòng đang kéo mờ 50%, vạch thả 2px `primary` trên hoặc dưới nhóm dòng cùng cha; cột **Check-In** sau cột Chuyển, nút icon mở popup check-in, thuộc nhóm cột bị để trống ở dòng ngoài khung |
| Lặp lại | Dạng Tháng (FullCalendar, `buttons` thêm nút **Thêm Công việc** cạnh **Hôm nay**, `eventContent` vẽ `OccurrenceBadge`, tối đa 4 badge một ô rồi "+n") và dạng Tuần (`RecurringWeek`, bảng cuộn: cột trái dính tên việc, 15 cột ngày T-4 … T+10, ngày quá khứ nền `bg-page` tối hơn nền bảng ở cả sáng và tối, hôm nay viền `primary`, hàng cao 44px); chuyển bằng `SegmentedControl`. Badge theo token trạng thái: đã làm `status-done` + `CircleCheck`, bỏ lỡ `status-cancelled` + `CircleAlert`, hôm nay `status-in_progress` + viền, tương lai `status-todo`; chú giải `OccurrenceLegend` ở thanh trên giải nghĩa bốn tình trạng này; ngày quá khứ hoặc hôm nay mà dấu chưa tải thì `status-todo` không icon (không báo "bỏ lỡ"). Tải lỗi: thanh báo `role="alert"` trên Lịch kèm nút **Thử lại** |
| Lịch | Hàng công cụ: rãnh Tuần/Tháng, tên tháng, **Hôm nay**, tháng trước, sau (chỉ dạng Tháng), chú giải bên phải; lưới phẳng không khung; thanh việc bỏ nhãn cấp Subtask; số ngày ngoài tháng dùng `text-muted`; mục đang xem viền `primary`; vẽ lại khi vùng đổi bề rộng |
| Gantt | Mục cha là thanh mảnh; mọi thanh không viền, phần hoàn thành tô từ trái bằng màu viền pha 45% với nền, icon trên thanh dùng màu `-text`; Urgent giữ viền hồng; vạch hôm nay; cột Tên kéo được từ 768px; tay nắm đổi thứ tự ở đầu ô Tên, vạch thả 2px `primary`; mục thiếu một ngày là huy hiệu tròn 20px có viền và icon trạng thái, kéo thì hiện khung nét đứt `primary`; mục thiếu cả hai: dòng trống con trỏ `copy`; cảm ứng chỉ xem |
| Dependency | Popup `Dialog` cỡ `xl`: trái ô tìm và `OutlineTree` (mục không chọn được mờ, tooltip nêu lý do), phải hai card Node 1, Node 2, **Đảo thứ tự**, **Kết nối** (primary), lý do lỗi cạnh nút; điện thoại xếp dọc. Gantt: mũi tên 1.5px màu `text-secondary` từ cuối thanh trước tới đầu thanh sau, không nhận chuột |
| Hôm nay | Hàng lọc `ToolbarButton` kèm số (Quá hạn có việc thì số đỏ); bảng phẳng, cấp dưới mở tại chỗ; tay nắm đổi thứ tự chỉ ở **Của tôi**; cột Còn lại dùng `DaysLeft`; ẩn cột Bắt đầu khi vùng bảng dưới 720px; dưới 640px mỗi dòng xếp thành khối; icon `ListTree` cạnh tên để xem trong Danh sách (dòng đích tô `selected` 3 giây) |
| Kanban | Cột có card chia đều (tối thiểu 144px, cuộn trong khung), cột trạng thái trống thu còn 44px (tên dọc, số 0) và mở ra khi kéo card tới; cột nền trong, viền 1px, card chỉ đổ bóng khi đang kéo, đầu cột là pill trạng thái và số card; bên trái hàng chú giải là đường dẫn phân cấp `PathBar` (`/`, phần cuối đậm, mỗi phần là nút); card: nhãn cấp, cờ Urgent, tay nắm `GripVertical`, tên, Assignee, ngày, %; đang kéo card nghiêng 2°, cột đích viền `primary`, cột không nhận mờ 40%; đổi chỗ thì trượt 300ms (luôn chạy) |
| Excel | Bảng kẻ ô, tiêu đề dính; cột theo phần trăm vừa khung, chữ 11–14px theo bề rộng, hẹp hơn 900px mới cuộn ngang; mép cột kéo được (`separator`, mũi tên, bấm đúp về mặc định); tiêu đề sort là nút như Danh sách; ô là input không viền, focus có vòng `focus` bên trong; nền dòng: Space tím, Project xanh trời, Epic hồng tím, Task vàng nhạt, Subtask không màu; thanh trên: đường dẫn, số ô chưa lưu, **Bỏ thay đổi**, **Lưu** (primary), nút toàn màn hình (khung phủ cửa sổ như Mindmap) |
| Mindmap | Trái sang phải; tô sáng đích hợp lệ khi kéo; con cháu đi theo nút; node đang chọn viền `primary`; node vừa tạo được đưa vào giữa khung; bấm chữ tên sửa tại chỗ; bấm node mở, đóng cấp ngay dưới (chuyển động 400ms, đường nối đi theo), nút bút dưới nút đóng mở mở chi tiết; thả vào khoảng giữa các node cùng cha (còn trong cột của mình) thì đổi thứ tự; toàn màn hình là khung phủ cửa sổ, nằm dưới bảng trượt, hộp thoại, thông báo và tooltip |

## 9. Tiếp cận

- Tương phản chữ đạt AA cả hai chế độ.
- Dùng được bằng bàn phím, focus nhìn thấy rõ.
- Dùng thẻ đúng nghĩa (`button`, `table`, `nav`); thêm `aria-*` khi cần.
- Mỗi màn hình có một `h1` (ẩn bằng `sr-only` khi chỗ đó là đường dẫn).
- Điểm Tab đầu tiên sau khi đăng nhập là **Bỏ qua tới nội dung**, đưa focus vào `main` mà không đổi URL.
- Thành phần tự dựng có `role="button"` nhận cả Enter và Space.

## 10. Theme

| Theme | Nền tảng | Ghi chú |
|---|---|---|
| Sáng | `:root` | |
| Tối | `:root.dark` | |
| Pastel Brown | Tối + `[data-theme='tokyo']` (giữ id cũ) | Nâu mocha, chữ kem, nút nâu pastel |
| Grey Paper | Sáng + `[data-theme='grey']` | Nền trắng và pastel đều ngả xám |

- Lần đầu theo cài đặt hệ điều hành (Sáng hoặc Tối); sau đó nhớ lựa chọn của người dùng.
- Nút ở header xoay vòng theo thứ tự bảng trên; icon là theme sẽ chuyển tới. Cài đặt → Giao diện chọn thẳng.
- Đặt `data-theme`, `data-color-scheme` và (theme tối) `.dark` trên thẻ `html`.
- Theme mới chỉ đè biến màu trong `tokens.css`, gồm cả biến bảng màu Tailwind (`--color-slate-*`, `--color-white`…)
  vì một số màn còn dùng thẳng. Không thêm màu riêng theo theme trong JSX.
- Tương phản chữ tối thiểu 4,5:1 (`themeContrast.test.ts`).
- Mọi thay đổi giao diện kiểm Sáng, Tối; đổi màu hoặc token thì kiểm đủ 4 theme.
