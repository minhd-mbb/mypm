# UI/UX Audit — MyPM

Ngày: 2027-01-01 · Build được xem: 261230.1234 · Định hướng: **Premium Productivity**, có Light và Dark.

Đợt này chỉ audit: **không sửa mã nguồn, database, API, đăng nhập, phân quyền hay quy tắc nghiệp vụ.**
Component và token: [COMPONENT_INVENTORY.md](COMPONENT_INVENTORY.md).

## 0. Tóm tắt

Nền tảng tốt: token màu ngữ nghĩa, một họ icon, hộp thoại và thông báo thống nhất, cả 4 theme đều đọc được.
Vấn đề chính không nằm ở màu sắc mà ở **không gian cho nội dung**, **định dạng không nhất quán** và **ô nhập chưa
theo hệ thống**.

| Mức | Số lỗi | Nổi bật |
|---|---|---|
| Critical | 0 | — |
| High | 3 | Tên công việc xuống 3 dòng ở 1280px; biến mất ở 390px; Lịch chỉ dùng màu để báo trạng thái |
| Medium | 8 | Định dạng ngày, viền và kiểu ô nhập, thanh công cụ chiếm chỗ, Recurring trống không giải thích |
| Low | 10 | Chữ 10px, `title=`, phím Space, thiếu `h1`… |

UX-007 sẽ là **Critical** nếu chủ dự án coi điện thoại là nền tảng phải dùng được ngay.

## 1. Phạm vi, phương pháp, giới hạn

**Cách làm:** đọc mã; chạy giao diện thật với API giả trong trình duyệt (dữ liệu mẫu của dự án, ngày được dời cho
gần hiện tại); chụp màn hình ở Light và Dark (Dark chỉ một số view), các bề rộng 1440, 1280, 768, 390 (768 và 390 chỉ một số màn hình); đo tương phản từ giá trị token; đo bề rộng cột
trên trang. Không chạy `npm run dev` để tránh đọc `.env.local` và chạm database chưa rõ.

**Ảnh bằng chứng:** [screenshots/](screenshots/) (toàn dữ liệu giả).

**Tài liệu còn thiếu:** `docs/ui-ux/DESIGN_SYSTEM.md`, `docs/ui-ux/UI_UX_ROADMAP.md` (được nêu trong yêu cầu) và
`UI_UX_AUDIT_TEMPLATE.md` (skill `ui-ux-system` yêu cầu) **không có trong repo**. Audit này dùng skill
`ui-ux-system` và `UI-DESIGN.md` làm chuẩn đối chiếu. Nếu hai file kia nằm ở máy khác, cần đối chiếu lại.

**Chưa đưa vào audit:** `brd/notes-design-kit/` (chưa commit, các file ghi lúc 07:18–07:19 ngày 2027-01-01) đề
xuất thiết kế lại riêng Notes. Audit không dựa vào bộ này; xem câu hỏi 6 ở mục 10.

**Chưa kiểm:** dữ liệu thật và API thật (hiệu năng, trạng thái lưu lỗi, mất mạng); thao tác kéo thả; popup
Check-in, Dependency, Feedback, bảng việc lặp lại; dùng toàn bộ bằng bàn phím và trình đọc màn hình; theme
Pastel Brown và Grey Paper bằng ảnh (chỉ đo tương phản); thiết bị cảm ứng thật; Safari, Firefox; console và mạng.
Không chạy lint, test, build vì không đổi mã.

**Cách đọc mức độ:** Critical = chặn việc chính, rào cản tiếp cận nghiêm trọng hoặc mất dữ liệu · High = làm chậm
hoặc gây nhầm rõ ở việc làm thường xuyên · Medium = khó chịu, thiếu nhất quán, còn đường vòng · Low = đánh bóng.
Cỡ: XS (< 1 file, vài dòng), S (1–3 file), M (một module hoặc một component dùng chung), L (nhiều module).

Mục 5 là **lỗi** (có bằng chứng, trái chuẩn đã chốt hoặc cản việc). Mục 6 là **cơ hội thiết kế** (thẩm mỹ, sở
thích), không phải lỗi.

## 2. Kiến trúc frontend

- React 19, TypeScript strict, Vite, React Router, Tailwind CSS v4, Radix UI, Phosphor, Zustand, FullCalendar,
  React Flow, Tiptap.
- `src/app/` (khởi động, router, đăng nhập, feedback) · `src/shared/` (`ui`, `layout`, `lib`, `styles`,
  `mindmap`, `auth`) · `src/modules/<id>/` (`index.ts`, `domain`, `store`, `sync`, `components`, `views`).
- Khung: thanh module 64px (từ `lg`) → `ModuleFrame` (sidebar tùy chọn, kéo rộng được, thành drawer dưới `lg`;
  header; nội dung; thanh dưới trên điện thoại) → thanh trạng thái ở đáy. Module tải lười, mỗi module có
  `ErrorBoundary`.
- Ranh giới tốt cho đợt nâng cấp: quy tắc nghiệp vụ ở `domain/`, giao diện đi qua `store/`, module chỉ gọi nhau
  qua `index.ts`. Đổi giao diện không cần chạm `domain/`, `sync/`, `server/`.

## 3. Module, route, màn hình

| Module | Route | Màn hình chính | Bố cục |
|---|---|---|---|
| Dự án | `/projects/:view` (`?scope`, `item`, `new`, `tab`) | today, list, calendar (Tháng/Tuần), recurring (Tháng/Tuần), gantt, kanban, excel, mindmap; drawer Chi tiết, Thêm mới, Việc lặp lại, Lịch sử check-in; hộp thoại Dependency | Cây bên trái + view |
| Free mindmap | `/mindmaps`, `/mindmaps/:id` | Danh sách bản vẽ, khung vẽ, drawer node | Danh sách + canvas |
| Notes | `/notes?folder&note` | Cây folder, danh sách note, trình soạn, biểu đồ | 3 cột; dưới 768px một cột |
| Báo cáo | `/reports/due`, `/reports/checkin` | Hạn công việc (10 bộ lọc), Check-in (lưới + nhật ký) | Cây + tab + bảng |
| Cài đặt | `/settings/appearance`, `data`, `holidays`, `users`, `users/new`, `users/:id/{info,access,password}` | `holidays`, `users` chỉ Superadmin | Menu trái + form hẹp |
| Đăng nhập | `/login` | Form đăng nhập, captcha | Một khung giữa, không thanh module |
| Khác | `*` | Không tìm thấy; Chưa được cấp chức năng | `ModuleFrame` |

Các module **không cùng một bố cục**; lộ trình giữ khác biệt đó và chỉ thống nhất token, component, đầu trang.

## 4. Điểm đang tốt, nên giữ

- Chữ phụ, chữ mờ trên nền `surface` đạt 5,4:1 trở lên ở cả 4 theme; vòng focus rõ (6:1 trở lên).
- Hộp thoại xóa nói rõ số mục bị xóa và không hoàn tác được.
- `EmptyState` dùng thống nhất cho rỗng, đang tải, lỗi; lỗi tải có nút Thử lại.
- Ở Danh sách, Gantt, Kanban, báo cáo trạng thái có chữ hoặc icon, không chỉ dựa vào màu.
- Drawer Chi tiết: thông tin theo nhóm, đóng bằng Esc; nút chỉ có icon có `aria-label`.
- Đổi cột, đổi thứ tự thẻ Kanban và đổi rộng cột Excel làm được bằng bàn phím.

## 5. Vấn đề UX (lỗi)

### 5.1 Chung cho nhiều module

#### UX-001 · Medium · M — Định dạng ngày không nhất quán
- **Màn hình:** Danh sách, Excel, Chi tiết, Thêm mới, Ngày lễ.
- **Bằng chứng:** ô ngày hiện `MM/DD/YYYY` trong khi Today, Kanban, báo cáo và danh sách ngày lễ hiện
  `dd/MM`. Ảnh [list-light-1280](screenshots/list-light-1280.jpg), [holidays](screenshots/holidays.jpg).
  `shared/ui/DateInput.tsx` dùng `type="date"` của trình duyệt. Trái UI-DESIGN (`dd/MM/yyyy`).
- **Ảnh hưởng:** dễ đọc nhầm ngày và tháng (`01/02/2027`).
- **Độ tin cậy:** Trung bình. Định dạng phụ thuộc ngôn ngữ trình duyệt; máy đặt tiếng Việt sẽ hiện đúng. Cần chủ
  dự án xác nhận trên máy thật.
- **Đề xuất:** nếu máy thật hiện sai, hiển thị chữ `dd/MM/yyyy` phủ trên ô và giữ lịch gốc.
- **Rủi ro:** `DateInput` có quy tắc lưu (chỉ giá trị hợp lệ, Enter hoặc rời ô); không được đổi.

#### UX-002 · Medium · S — Viền ô nhập quá nhạt
- **Màn hình:** mọi form, cả hai theme. [login](screenshots/login.jpg)
- **Bằng chứng:** viền so với nền ô: token `border-strong` 1,48:1 (Sáng), 1,72:1 (Tối); `.field` dùng
  `slate-300`, cũng quanh 1,5:1. Chuẩn WCAG 1.4.11 là 3:1.
- **Ảnh hưởng:** khó thấy ô nhập ở đâu, nhất là khi ô rỗng.
- **Đề xuất:** thêm token viền ô nhập đạt 3:1. **Rủi ro:** chỉ về nhìn.

#### UX-003 · Medium · M — Ô nhập mỗi nơi một kiểu
- **Bằng chứng:** `.field` dùng màu thô và vòng focus mờ `ring-indigo-500/20` (UI-DESIGN cấm vòng mờ);
  `HolidaysPage`, `SheetView`, `NoteList` tự định nghĩa kiểu riêng; `select` gốc ở 6 file.
- **Ảnh hưởng:** focus và kích thước ô khác nhau giữa các form; theme mới phải đè màu thô.
- **Đề xuất:** `Field` + `TextField` + `Select` theo token. **Rủi ro:** test tìm ô theo nhãn phải giữ nguyên nhãn.

#### UX-004 · Low · S — Còn dùng `title=` để nói thông tin
- **Bằng chứng:** `CalendarView.tsx:133,258`, `GanttView.tsx:444,454,494`, `MapList.tsx:82,85`, `TodayView.tsx:273,327,332`,
  `ObjectActions.tsx:94,102`, `CheckInJournal.tsx:60`, `DueReportView.tsx:49`. UI-DESIGN: không dùng `title`.
- **Ảnh hưởng:** gợi ý không hiện khi dùng bàn phím, cảm ứng; hiện chậm.
- **Đề xuất:** dùng `Tooltip`.

#### UX-005 · Low · S — Thiếu tiêu đề trang và đường tắt bàn phím
- **Bằng chứng:** Dự án, Notes, Free mindmap không có `h1`; không có liên kết "bỏ qua tới nội dung" (8 lần Tab
  mới tới nút toàn màn hình ở thanh trái, chưa tới nội dung).
- **Đề xuất:** `PageHeader` có `h1`, thêm skip link trong `ModuleFrame`.

#### UX-006 · Low · XS — Màn đăng nhập hiện "Saved"
- **Bằng chứng:** [login](screenshots/login.jpg); `App.tsx:104` hiện `ProjectsStatus` khi đường dẫn không thuộc
  module nào, kể cả chưa đăng nhập.
- **Đề xuất:** chỉ hiện khi đã đăng nhập.

### 5.2 Màn hình hẹp (390px)

Chủ dự án đã chốt trước đó: giao diện điện thoại thiết kế sau. Các mục này ghi để quyết định, **không tự đưa vào
đợt đầu**.

#### UX-007 · High (Critical nếu cần dùng ngay) · M — Tên công việc biến mất
- **Bằng chứng:** [list-light-390](screenshots/list-light-390.jpg), [gantt-light-390](screenshots/gantt-light-390.jpg).
  Bề rộng tên đo được trên 10 dòng đầu: 14, 0, 0, 0, 14, 32, 14, 14, 14, 50px.
- **Ảnh hưởng:** không biết dòng nào là việc nào.
- **Đề xuất:** dưới `sm` bỏ bớt cột phụ, đường cây và nút phụ; tên chiếm dòng riêng. **Rủi ro:** `ListView`,
  `GanttView` là hai view phức tạp nhất.

#### UX-008 · Medium · M — Thanh công cụ chiếm gần nửa màn hình
- **Bằng chứng:** Danh sách: thanh công cụ và chú giải cao 369/844px. Báo cáo hạn: 10 chip lọc thành 4 hàng
  ([ảnh](screenshots/reports-due-390.jpg)). Notes: thanh định dạng 4 hàng ([ảnh](screenshots/notes-390.jpg)).
- **Đề xuất:** gom vào menu "Bộ lọc", "Thêm"; thanh định dạng cuộn ngang một hàng.

#### UX-009 · Low · S — Hai view nằm ngoài thanh dưới
- **Bằng chứng:** thanh dưới rộng 512px trên màn 390px; Excel và Mindmap phải cuộn mới thấy.

#### UX-010 · Low · M — Cảm ứng không kéo được thẻ Kanban, chấm ở Lịch tuần
- **Bằng chứng:** `KanbanView.tsx`, `CalendarView.tsx` bỏ qua `pointerType === 'touch'` (chủ ý để cuộn mượt).
- **Đề xuất:** thêm menu "Chuyển trạng thái" trên thẻ. Không đổi quy tắc chuyển trạng thái.

### 5.3 Dự án

#### UX-011 · High · M — Danh sách ở 1280px: cột tên quá hẹp
- **Bằng chứng:** [list-light-1280](screenshots/list-light-1280.jpg). Cột tên 169px; trong ảnh có 4 dòng bị cao lên, ba dòng
  trong đó xếp tên thành 3 hàng ("Cổng / khách / hàng"). UI-DESIGN yêu cầu vừa khung ở 1280px.
- **Ảnh hưởng:** màn hình dùng nhiều nhất khó quét mắt, mỗi trang ít việc hơn.
- **Đề xuất:** đặt bề rộng tối thiểu cho cột tên; thu hoặc gộp cột "Chuyển" (128px) và "Trạng thái" (100px) vì
  cùng một thông tin; cho ẩn cột. Gộp hay ẩn cột là đổi giao diện người dùng quen, **cần chủ dự án chọn**.
- **Rủi ro:** đổi trạng thái nhanh bằng chữ T/P/D/C/H phải giữ.

#### UX-012 · High · S — Lịch hạn chót chỉ dùng màu để báo trạng thái
- **Bằng chứng:** [calendar-light](screenshots/calendar-light.jpg); `CalendarView.tsx:134` (vạch màu bên trái),
  `:259` (chấm màu). Tên trạng thái chỉ có ở `title`/`aria-label`. Trái UI-DESIGN và WCAG 1.4.1.
- **Ảnh hưởng:** người khó phân biệt màu, hoặc dùng cảm ứng, phải mở từng mục.
- **Đề xuất:** thêm `StatusIcon` vào nhãn và chấm. **Rủi ro:** bớt chỗ cho tên.

#### UX-013 · Medium · S — Recurring trống ở gốc mà không giải thích
- **Bằng chứng:** [recurring-root-empty](screenshots/recurring-root-empty.jpg) trống hoàn toàn dù có việc lặp lại
  gán cho Project. `domain/recurringScope.ts` chỉ hiện ở gốc việc gán cho Space.
- **Ảnh hưởng:** dễ tưởng mất dữ liệu.
- **Đề xuất:** giữ nguyên quy tắc, thêm dòng "Còn N việc ở Project: chọn ở cây bên trái".

#### UX-014 · Medium · XS — Excel cắt tên giữa chữ
- **Bằng chứng:** [excel-light](screenshots/excel-light.jpg): tên bị cắt không có dấu `…`, trong khi cột Assignee,
  Mô tả rộng và trống.
- **Đề xuất:** cho cột Công việc rộng hơn mặc định (`domain/sheetColumns.ts`, chỉ là số liệu trình bày), thêm
  ellipsis. Người đã tự kéo cột thì giữ bề rộng của họ.

#### UX-015 · Medium · S — Mô tả chỉ nhập được một dòng
- **Bằng chứng:** `DetailPanel.tsx:256`, `CreatePanel.tsx:331` dùng `input type="text"`.
- **Ảnh hưởng:** mô tả dài phải kéo con trỏ để đọc.
- **Đề xuất:** ô tự giãn dòng. **Rủi ro:** cho phép xuống dòng là **đổi dữ liệu** (kiểm tra server, xuất Excel,
  Excel-view). Cách an toàn: chỉ bọc dòng khi hiển thị, không cho Enter.

#### UX-016 · Low · XS — Thanh Gantt không phản hồi phím Space
- **Bằng chứng:** `GanttView.tsx`: phần tử `role="button"` chỉ xử lý `Enter`.

#### UX-017 · Low · XS — Nhãn cấp dùng chữ 10px
- **Bằng chứng:** `common.tsx` (`text-[10px]`); UI-DESIGN: không có chữ dưới 11px.

### 5.4 Free mindmap, Notes, Báo cáo

- **Free mindmap:** ngoài UX-003, UX-004, UX-005 chưa thấy lỗi riêng trong phạm vi đã xem (chưa thử kéo thả).

#### UX-018 · Low · XS — Dòng chữ không giới hạn độ rộng
- **Màn hình:** Notes, trình soạn.
- **Bằng chứng:** trong `modules/notes` không có giới hạn `max-width` cho vùng soạn; ở 1920px một dòng sẽ
  khoảng 1300px. Suy từ mã, chưa chụp ở 1920px.
- **Đề xuất:** giới hạn khoảng 75–90 ký tự, căn giữa; bảng và biểu đồ được rộng hơn.

- **Báo cáo:** lỗi chính là ở màn hẹp (UX-008). Các điểm khác là DO-07, DO-08.

### 5.5 Cài đặt

#### UX-019 · Low · S — Nút Lưu mỗi form đặt một kiểu
- **Bằng chứng:** Chi tiết có thanh chân Save/Reset/Xóa; Thêm mới đặt Save cuối form; form user đặt nút kiểu khác;
  chữ "Save" và "Lưu" lẫn nhau.
- **Đề xuất:** `Drawer` có vùng chân cố định; chốt một bộ chữ.

#### UX-020 · Medium · XS — Trang Dữ liệu hiện lệnh dành cho lập trình viên
- **Bằng chứng:** `SettingsModule.tsx:52-57`: "Nạp lại dữ liệu mẫu… `npm run db:seed -- --reset`", hiện cho mọi
  người dùng, cả production.
- **Ảnh hưởng:** người dùng không làm được, và đó là lệnh xóa dữ liệu.
- **Đề xuất:** chỉ hiện khi chạy local, hoặc bỏ trang.

### 5.6 Theme

#### UX-021 · Low · XS — Grey Paper: hai chữ trạng thái dưới 4,5:1
- **Bằng chứng:** To Do và Cancelled đạt 4,43:1 (đo từ token).

## 6. Cơ hội thiết kế (không phải lỗi)

| ID | Gợi ý | Ghi chú |
|---|---|---|
| DO-01 | Phân cấp nút: giữ một nút chính, các nút còn lại nhẹ hơn; cân nhắc bỏ IN HOA | Hiện mọi nút đậm, IN HOA, ngang hàng nhau. **Đụng quy tắc đã chốt 2026-12-13** (mục 10) |
| DO-02 | Tách bậc nền rõ hơn: Sáng page/surface 1,05:1; Tối nền gần đen, viền mờ (1,2:1) | Trọng tâm của "Premium": phân lớp bằng nền, bớt viền |
| DO-03 | Nền nút phụ rõ hơn (1,16–1,25:1) | Không bắt buộc theo WCAG vì đã có chữ |
| DO-04 | Lịch tháng bớt dày: ít mục mỗi ô, tiêu đề viết hoa đầu câu, nút điều hướng theo kiểu ứng dụng | |
| DO-05 | Kanban ở gốc: nói rõ đang xem cấp nào, cách đi xuống; bỏ chữ "MyPM" lặp | Hành vi đúng thiết kế, chỉ khó hiểu |
| DO-06 | Notes: bớt chữ "Notes" lặp 3 lần; cân nhắc nền giấy ở theme tối | Folder hiện cả ở cây và danh sách là chủ ý |
| DO-07 | Báo cáo: đầu bảng xám đậm nổi hơn các bảng khác | Đúng tài liệu component, chỉ khác phong cách |
| DO-08 | Báo cáo: tiêu đề trang trùng tên tab; 10 chip lọc ngang hàng, nên nhóm | |
| DO-09 | Thống nhất ngôn ngữ nhãn (Today, Calendar, Save, Assignee, Check-in…) | Lựa chọn của chủ dự án, không mặc định đổi |
| DO-10 | Cài đặt: cột nội dung hẹp dồn trái, trống nhiều | |
| DO-11 | Đăng nhập dùng icon bảng kẹp thay vì logo `apps.png` | |
| DO-12 | Mindmap: chữ phụ trên node nhỏ, dòng gợi ý chiếm chỗ thường trực, lẫn "nút" và "node" | |

## 7. Giải quyết được bằng component và token dùng chung

| Làm một lần | Giải quyết |
|---|---|
| Token viền ô nhập + `Field`, `TextField`, `Select`, `Checkbox` | UX-002, UX-003, một phần UX-015 |
| Utility vòng focus, thay màu thô bằng token | UX-003, nền cho DO-02 |
| `Badge`/`Tag` (nâng `StatusPill`, `TypeBadge`, `UrgentFlag`, thêm token cấp) | UX-017, UX-012, UX-021 |
| `Toolbar` có gom vào menu khi hẹp | UX-008, DO-01, DO-08 |
| `PageHeader` + skip link trong `ModuleFrame` | UX-005, DO-05, DO-08 |
| `Drawer` có vùng chân | UX-019 |
| Quy định dùng `Tooltip` | UX-004 |
| `DateInput` | UX-001 (các form hưởng; bảng Excel dùng ô ngày riêng) |

**Phải sửa riêng từng màn hình:** UX-006, UX-007, UX-009, UX-010, UX-011, UX-013, UX-014, UX-016, UX-018, UX-020.

## 8. Lộ trình đề xuất

Mỗi đợt làm theo quy trình của repo: tài liệu thiết kế → chủ dự án duyệt → kế hoạch → TDD → kiểm tra Light/Dark ở
1440/1280/768 (390 nếu vào phạm vi) → chụp trước/sau. Mỗi đợt phát hành được riêng.

| Đợt | Nội dung | Mục | Cỡ |
|---|---|---|---|
| 0 | Chốt quyết định ở mục 10; viết `DESIGN_SYSTEM.md` và `UI_UX_ROADMAP.md` | DO-01, DO-02 | S |
| 1 | **Sửa lỗi nhỏ, lợi ngay:** icon trạng thái ở Lịch, chữ 10px, phím Space, "Saved" ở đăng nhập, trang Dữ liệu, cột Excel, gợi ý Recurring, tương phản Grey | 006, 012, 013, 014, 016, 017, 020, 021 | S |
| 2 | **Nền tảng:** token chữ, khoảng cách, bo góc, đổ bóng, bậc nền, viền ô nhập, token cấp; utility focus; thay màu thô; xóa `.btn`, `.icon-btn` | 002, DO-02 | M |
| 3 | **Component:** `Field`, `TextField`, `Select`, `Badge`, `Toolbar`, `PageHeader`, chân `Drawer` | 003, 004, 005, 019 | M |
| 4 | **Cuốn chiếu từng module:** Danh sách → Chi tiết/Thêm mới → Gantt, Kanban, Excel, Today → Lịch → Notes → Báo cáo → Cài đặt, Đăng nhập → Mindmap | 001, 011, 015, 018, DO còn lại | L |
| 5 | Rà hồi quy, ảnh trước/sau, cập nhật `UI-DESIGN.md`, `COMPONENTS.md` | — | S |
| Sau | Điện thoại | 007, 008, 009, 010 | L |

Danh sách đi đầu ở đợt 4 vì dùng nhiều nhất và có lỗi High.

## 9. Rủi ro tới nghiệp vụ và chức năng

| Rủi ro | Ở đâu | Cách tránh |
|---|---|---|
| Thay `select`, ô ngày bằng component làm đổi lúc lưu | `DateInput`, `SheetView`, `StatusField`, `CreatePanel` | Giữ nguyên hợp đồng commit; chạy test hiện có trước và sau |
| Đổi trạng thái mục cha mất bước xác nhận | Danh sách, Kanban, Excel (`useStatusChange`) | Không viết lại; component mới chỉ bọc ngoài |
| Bản nháp Excel, hỏi lưu khi rời trang, dán khối ô, phím mũi tên | `SheetView`, `SheetDraftGuard` | Không đổi cấu trúc bảng; `data-field`, `data-row` giữ nguyên |
| Kéo thả hỏng do đổi DOM hoặc kích thước | Gantt (`ROW_H`, `data-*`), Kanban, Lịch, Notes, Mindmap | Giữ thuộc tính `data-*`; thử tay sau mỗi đợt |
| Xuất Excel Gantt lệch | Gantt, `ExportButton` | Không đụng dữ liệu dòng khi đổi giao diện |
| Ẩn nút theo quyền bị lộ hoặc mất | Mọi view dùng `useRightsOf`, `canAccess` | Không đổi điều kiện hiển thị; kiểm bằng tài khoản thường và Superadmin |
| Mất nội dung note đang gõ, xung đột phiên bản | Notes editor, biểu đồ | Không thay Tiptap; không đổi thời điểm lưu |
| URL, trạng thái đã nhớ (view, scope, bề rộng cột, theme) | `url.ts`, `store/ui`, localStorage | Không đổi tên tham số và khóa lưu |
| Test dựa vào nhãn, vai trò | Toàn bộ | Đổi chữ nhãn (DO-09) là một thay đổi riêng, có chủ ý |
| Theme Pastel Brown, Grey Paper vỡ khi đổi token | `tokens.css` | Mỗi token mới phải khai đủ 4 theme |

Không đợt nào cần đổi database, API, đăng nhập hay phân quyền. Riêng cho phép xuống dòng ở Mô tả (UX-015) sẽ đổi
dữ liệu, nên không nằm trong lộ trình nếu chưa được đồng ý riêng.

## 10. Quyết định cần chủ dự án

| # | Câu hỏi | Đề xuất |
|---|---|---|
| 1 | Kiểu nút: giữ viên thuốc, IN HOA (chốt 2026-12-13) hay theo nguyên tắc của skill (hạn chế IN HOA và bo tròn mọi nơi)? | Giữ viên thuốc; giảm số nút đậm; chỉ bỏ IN HOA nếu chủ dự án muốn |
| 2 | Theme: yêu cầu nêu Light và Dark; Pastel Brown và Grey Paper giữ hay bỏ? | Giữ, nhưng chỉ thiết kế kỹ Light/Dark, hai theme kia chỉ bảo đảm đọc được |
| 3 | Điện thoại có vào đợt này không? | Không; làm đợt riêng sau |
| 4 | `DESIGN_SYSTEM.md`, `UI_UX_ROADMAP.md`: có sẵn ở nơi khác, hay soạn mới từ audit này? | Soạn mới ở đợt 0 |
| 5 | Ô ngày trên máy thật có hiện `dd/MM/yyyy` không? | Nếu có, bỏ UX-001 phần ô nhập |
| 6 | `brd/notes-design-kit/` có phải hướng cho Notes không? Nó khác hiện trạng ở: màu nhấn olive thay indigo, font Geist và Source Serif 4 tải từ Google Fonts, thư viện `cmdk`, thêm tìm kiếm, bỏ nút Save (đổi hành vi lưu), sentence case | Nếu dùng: chỉ lấy ý bố cục và đọc (gộp sidebar, dòng tối đa 720px) vào đợt 4; màu, font, thư viện, cách lưu cần duyệt riêng để không lệch các module khác |
