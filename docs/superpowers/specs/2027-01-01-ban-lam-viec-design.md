# Thiết kế giao diện "Bàn làm việc" cho toàn ứng dụng — 2027-01-01

Trạng thái: **đã duyệt ngày 2027-01-01**, với một thay đổi: giữ cột Chuyển (T P D C H) ở Danh sách. Chưa sửa mã ứng
dụng. Mã yêu cầu: REQ-20270101-05.

Nguồn: [rà soát](../../ui-ux/redesign/2027-01-01-ra-soat-va-de-xuat.md),
[prototype hướng B và C](../../ui-ux/redesign/2027-01-01-prototype-b-c.html). Chủ dự án chọn hướng C và bỏ nút viên thuốc.

## 1. Mục đích

Làm MyPM thành chỗ làm việc: nhìn nhiều việc một lúc, sửa một việc mà không rời danh sách, và phân biệt ngay đâu là
dữ liệu, đâu là lựa chọn, đâu là lệnh.

**Bốn nguyên tắc**

1. **Bảng phẳng.** Dữ liệu nằm trong dòng, ngăn bằng đường 1px. Không bọc card trong card. Card chỉ còn ở Kanban,
   node Mindmap, trang giấy Notes và khung đăng nhập.
2. **Chi tiết ghim bên phải**, không che và không khóa phần còn lại.
3. **Mỗi màn một đầu trang:** đường dẫn, tên các view bằng chữ, một nút chính. Dưới đó một hàng công cụ: lựa chọn bên
   trái, chú giải lọc bên phải.
4. **Hình dạng nói lên loại điều khiển:** rãnh là chọn một chế độ; nút bo 8px là lệnh; chip 6px là trạng thái.

## 2. Phạm vi

**Làm:** mọi màn hình trên máy tính, cả bốn theme.

**Không làm trong thiết kế này**

- Bố cục riêng cho điện thoại (để sau, như đã chốt). Dưới 640px giữ bố cục hiện tại, chỉ đổi dáng nút theo component.
- Đổi API, database, quyền, cách lưu (tự lưu, Save, hoàn tác), `DateInput`.
- Đổi bảng màu, font, bộ icon, thêm thư viện.
- Đổi lưới của Gantt, Excel, Lặp lại, khung vẽ Mindmap và trình soạn Notes.
- Chuyển bốn nút zoom khỏi thanh trái; dựng `DataTable` dùng chung.

**Coi là thất bại nếu:** sửa một việc mất nhiều bước hơn trước ở màn thường dùng (trừ mục 9, thay đổi hành vi, đã nêu);
bảng bị chật tới mức phải cuộn ngang ở 1280×800 khi mở chi tiết; số ở Hôm nay lệch với Báo cáo.

## 3. Các phương án đã xét

| Phương án | Được | Mất | Kết quả |
|---|---|---|---|
| A. Gọn lại: giữ khung, sửa từng lỗi | Rẻ, ít rủi ro | Vẫn drawer che, vẫn nút viên thuốc | Không chọn |
| B. Trung tâm hôm nay: Hôm nay hai cột | Thấy việc trễ rõ nhất | Card cao, một màn ít việc; chỉ đổi một màn | Không chọn |
| **C. Bàn làm việc** | Sửa việc không bị che, quét bảng nhanh, một ngôn ngữ cho mọi màn | Lớn nhất; khung chi tiết chiếm chỗ; sửa nhiều test và thói quen | **Chủ dự án chọn** |

Khung chi tiết ghim, ba cách làm:

1. **Một component `SidePanel`, tự ghim khi đủ rộng, còn lại là drawer (chọn).** Năm chỗ đang dùng drawer chỉ đổi tên
   thẻ; màn hẹp và toàn màn hình giữ hành vi cũ.
2. Mỗi màn tự chia cột. Bị loại: lặp lại năm lần, mỗi nơi một kiểu đóng.
3. Luôn ghim, kể cả khi trống. Bị loại: mất bề rộng cả khi không xem chi tiết, và đổi nghĩa của `?item=`.

## 4. Nút, lựa chọn, trạng thái

Thay quy tắc nút chốt ngày 2026-12-13.

| Loại | Dáng |
|---|---|
| Nút chính | Nền `primary`, bo 8px, chữ thường đầu câu, đậm 600, icon bên phải |
| Nút thường | Nền `surface`, viền 1px `border-strong`, bo 8px |
| Nút mờ (`ghost`) | Không viền, không nền, hover đổi nền |
| Nút phá hủy | Nền `danger`, bo 8px |
| Nút chỉ icon | Vuông bo 8px |
| Nút đang bật (`aria-pressed`) | Nền `selected`, viền `primary`, chữ `selected` |
| Rãnh chọn | Khung nền `hover` bo 8px; mục chọn nền `surface` có bóng nhẹ, chữ đậm |
| Trạng thái, ô chọn trạng thái | Chip bo 6px, icon kèm chữ thường (`To Do`, `In Progress`…), màu trạng thái như cũ |
| Badge cấp, số đếm | Bo 4px; badge cấp giữ viết hoa |

- Chiều cao: 28px trong dòng bảng, 32px ở hàng công cụ, 40px ở form. Cảm ứng tối thiểu 44px như cũ.
- Bỏ biến thể `neutral` (xám đậm): **Reset** và **Thử lại** thành nút thường.
- `select.field` và `StatusField` đổi theo: bo 8px (chọn thường), bo 6px (trạng thái), không viết hoa.
- Vẫn tròn: avatar, chấm màu, núm thanh trượt, vòng tiến độ, badge "đã check-in" ở lưới Báo cáo.
- Viết hoa bằng CSS chỉ còn ở tiêu đề cột và badge cấp.

## 5. Khung chung

```text
┌────┬───────────┬──────────────────────────────────────┬─────────────┐
│    │ Cây       │ MyPM / Dự án   Hôm nay Danh sách …  [Thêm Epic +] │
│ Mô │  MyPM  20 ├──────────────────────────────────────┬─────────────┤
│ đun│  Công  13 │ [rãnh chọn] [lệnh]       chú giải lọc│ Chi tiết    │
│    │  Cá     7 ├──────────────────────────────────────┤ (ghim khi   │
│    │           │ bảng                                  │  đủ rộng)   │
├────┴───────────┴──────────────────────────────────────┴─────────────┤
│ Dòng phiên bản                                                       │
└──────────────────────────────────────────────────────────────────────┘
```

- **Tên view** thay tám icon: hàng tab chữ dùng `Tabs` có sẵn (tên đọc "Kiểu xem" giữ nguyên). Đầu trang hẹp hơn
  900px thì hàng tab xuống dòng riêng, cuộn ngang được, không quay về icon.
- **Nút chính của đầu trang:** "Thêm {cấp con của node đang chọn}", mở bảng thêm mới như nút `+`. Không có quyền hoặc
  node không thêm con được thì ẩn; view Lặp lại giữ nút thêm riêng của nó. Ở gốc MyPM chỉ Superadmin thấy "Thêm Space".
- **Cây bên trái:** thêm số việc đang mở ở mỗi node (việc cuối nhánh chưa Done, Cancelled, cùng định nghĩa với Báo
  cáo). Dòng bo 8px.
- **Thanh trái:** mục module bo 8px; avatar vẫn tròn.
- Dòng phiên bản, thông báo, hộp thoại giữ nguyên, chỉ đổi dáng nút.

## 6. Khung chi tiết (`SidePanel`)

### 6.1. Khi nào ghim

- Vùng của module (sau thanh trái và cây) rộng từ 920px: ghim bên phải, rộng 320px (384px khi vùng đó từ 1280px).
- Hẹp hơn, hoặc view đang toàn màn hình (Excel, Mindmap): drawer như hiện nay.
- Đo bằng bề rộng thật của vùng chứa, nên đúng cả khi phóng to và khi ẩn cây. Không đo được thì coi là hẹp (drawer).

### 6.2. Hành vi khi ghim

- Không nền mờ, không giữ focus. Danh sách bên trái vẫn bấm, cuộn, kéo thả được.
- Bấm việc khác thì khung đổi nội dung. Dòng của việc đang xem có nền `selected`.
- Mở bằng bàn phím thì focus vào khung; `Esc` khi focus đang trong khung thì đóng và trả focus về nơi mở.
- `?item=` giữ nghĩa cũ; Back đóng khung.
- Mỗi lúc chỉ một nội dung: Chi tiết, Thêm mới, Lịch sử check-in, Việc lặp lại hoặc Node mindmap. Mở cái mới thì cái
  cũ đóng theo quy tắc chữ chưa lưu.

### 6.3. Chữ chưa lưu

Hiện nay drawer khóa phần còn lại nên chỉ cần hỏi ở các liên kết trong khung. Khi ghim, người dùng bấm thẳng vào dòng
khác, nên câu hỏi **"Lưu thay đổi?"** (Ở lại / Bỏ / Lưu) phải đặt ở nơi đổi `item`: mọi thao tác trong ứng dụng làm
đổi hoặc đóng khung (bấm việc khác, đổi node trên cây, đổi view) đều hỏi. Nút Back của trình duyệt giữ như cũ: đóng, bản nháp còn trong bộ nhớ.

### 6.4. Nội dung Chi tiết

Giữ các ô và cách lưu hiện có. Thêm dòng **Check-in** (nút và lần gần nhất, dùng `CheckInCell`), vì cột Check-In có lúc
bị ẩn; và dòng **Còn lại** cạnh ngày. Thanh dưới **Save / Reset / Xóa** giữ thứ tự; Save vẫn đóng khung.

## 7. Từng màn

### 7.1. Hôm nay

```text
[Của tôi 4] [Quá hạn 6] [Đến hạn hôm nay 2] [Hold 1] [Lâu chưa check-in 5] [Gấp 2]
  Công việc                       Trạng thái    Bắt đầu  Kết thúc  Còn lại          Check-in  Hôm nay
⋮ ▸ Rà soát thanh toán            In Progress   29/12    01/01     Đến hạn hôm nay     ✓         ×
```

- Hàng lọc thay hai tab Today và Urgent. "Gấp" là tab Urgent cũ. URL: `?tab=urgent` giữ nguyên, thêm `overdue`,
  `due`, `hold`, `stale`; giá trị lạ về "Của tôi".
- **Quá hạn, Đến hạn hôm nay, Hold, Lâu chưa check-in** dùng đúng quy tắc của Báo cáo (việc cuối nhánh, chưa đóng).
  Quy tắc chuyển từ `reports/domain/due.ts`, và phần đọc check-in từ `reports/store`, sang module `projects` để hai
  màn dùng chung một cách tính.
- Không lọc theo node đang chọn trên cây (như Today và Urgent hiện nay), nên số bằng Báo cáo khi xem tất cả.
- Đang tải check-in thì ô "Lâu chưa check-in" hiện `…`, lỗi hiện `?`.
- Card đổi thành dòng bảng. Giữ đủ: mở cấp dưới tại chỗ (mỗi dòng con có check-in, nhớ trạng thái mở), kéo hoặc mũi
  tên đổi thứ tự (chỉ "Của tôi", trong cùng nhóm đang mở hoặc đã đóng), xem trong Danh sách, đổi trạng thái, bỏ khỏi
  Hôm nay. Ở các bộ lọc khác, cột cuối là nút bật tắt "Hôm nay", xếp theo hạn.
- "Còn lại" ghi bằng chữ: "Còn 2 ngày", "Đến hạn hôm nay", "Trễ 1 ngày" (ngày làm việc). Trễ thì chữ `danger`.

### 7.2. Danh sách

- Cột giữ nguyên: TT, Công việc, Trạng thái, **Chuyển (T P D C H)**, Check-In, Bắt đầu, Kết thúc, Số ngày, %, Tiến độ.
  Đổi trạng thái vẫn một cú bấm ở cột Chuyển. Cột Trạng thái chỉ để đọc, hiện bằng chip; giữ quy tắc in đậm hiện có.
- Khi vùng bảng hẹp (mở chi tiết, màn nhỏ), ẩn theo thứ tự; giá trị bị ẩn xem và sửa trong khung chi tiết:

| Bề rộng vùng bảng | Ẩn thêm |
|---|---|
| từ 940px | không ẩn |
| 820–939px | Tiến độ, Số ngày |
| dưới 820px | %, Check-In, Bắt đầu |

  Chuyển không bao giờ bị ẩn trên máy tính. Ở 1280px mở chi tiết còn: TT, Công việc, Trạng thái, Chuyển, Kết thúc.

- Hàng công cụ: rãnh "Mở đến"; nút Xuất Excel, Dependency; nút bật tắt Folder mode; chú giải lọc bên phải.
- Giữ: sửa ngày tại ô, khoanh nhánh, sắp xếp, đổi thứ tự, nút `+`.

### 7.3. Lịch và Lặp lại

- Hàng công cụ: rãnh Tháng/Tuần, nút Hôm nay và `‹ ›`, chú giải bên phải.
- Lịch trải phẳng, ô ngăn bằng đường 1px; thanh việc bo 4px; ngày ngoài tháng đạt tương phản 4,5:1; bỏ nhãn cấp của
  Subtask trên thanh. Việc đang xem được viền `primary`.
- Lịch vẽ lại theo bề rộng khi khung chi tiết mở, đóng.
- Lặp lại: bảng tuần giữ nguyên; bảng sửa việc lặp lại dùng `SidePanel`.

### 7.4. Gantt

Rãnh zoom, nút Hôm nay, rãnh Mở đến, nút Xuất Excel và Dependency, chú giải. Thanh và cách kéo giữ nguyên. Khi khung
chi tiết mở thì phần trục thời gian hẹp lại; cột Tên không vượt nửa vùng.

### 7.5. Kanban

- Cột nền trong, viền 1px, bo 8px; card viền 1px, chỉ đổ bóng khi đang kéo.
- Cột trạng thái không có card thu thành dải 44px (tên dọc và số 0), vẫn nhận thả; kéo card tới thì mở rộng. Cột Today
  không thu và vẫn có nền đậm hơn (UIX-04).
- Khung chi tiết mở mà đủ năm cột có card thì cuộn ngang trong khung.

### 7.6. Excel

Chỉ đổi nút của hàng công cụ (Bỏ thay đổi, Save, toàn màn hình). Lưới, bản nháp, tự lưu giữ nguyên.

### 7.7. Mindmap của Dự án và Free mindmap

Rãnh "Mở đến", ô tìm, nút zoom vuông. Bảng node dùng `SidePanel`; khung vẽ giữ vị trí khi bảng mở. Danh sách bản vẽ
chỉ đổi dáng dòng và nút.

### 7.8. Notes

Giữ bố cục vừa làm ngày 2027-01-01. Đổi dáng nút thanh định dạng, menu sắp xếp và nút trong hộp thoại.

### 7.9. Báo cáo

- Hai trang "Hạn công việc", "Check-in" thành tab chữ ở đầu trang, cùng chỗ với tên view của Dự án.
- Hàng tiêu chí dùng cùng kiểu với hàng lọc của Hôm nay, giữ vạch chia hai nhóm.
- Danh sách thành bảng: Công việc (đường dẫn, "Chờ …"), Trạng thái, Kết thúc, Còn lại, %. Bấm tên vẫn sang Danh sách.
- Check-in: rãnh Tuần/Tháng và nút kỳ trước, sau; lưới và nhật ký giữ nguyên.

### 7.10. Cài đặt

- Giao diện: rãnh chọn bốn theme thay bốn nút lệnh.
- Người dùng: bảng Tên đăng nhập, Vai trò, Trạng thái; nút "Thêm user".
- Ngày lễ: form một hàng và bảng. Chi tiết user và Dữ liệu: bỏ khung card, giữ tab.

### 7.11. Đăng nhập và hộp thoại

Hộp thoại và popover (Dependency, check-in, thanh trượt %) chỉ đổi dáng nút, ô chọn. Không đổi luồng. Màn rỗng, đang
tải, lỗi giữ nguyên.

## 8. Thành phần

Theo `UI-DESIGN.md` mục 5.0, duyệt thiết kế này là đồng ý dựng các mục sau. Không thêm thư viện.

| Thành phần | Mới hay sửa | Nơi dùng | Tham số và trạng thái |
|---|---|---|---|
| `SidePanel` (`shared/ui`) | Mới | Chi tiết, Thêm mới, Lịch sử check-in, Việc lặp lại, Node mindmap | `open`, `onClose`, `title`, `footer?`, `children`; ghim hoặc drawer tự chọn; `Esc`, trả focus. Để sau: kéo đổi độ rộng |
| `ModuleFrame` | Sửa | Mọi màn | Thêm chỗ đặt khung ghim; các nơi gọi `SidePanel` không phải chuyển lên `ModuleFrame` |
| `Button`, `ToolbarButton`, `SegmentedControl` | Sửa dáng | Mọi màn | Bỏ `neutral`; `ToolbarButton` thêm `count?`, `alert?` (số đỏ) cho hàng lọc |
| `Tabs` | Sửa | Tên view Dự án, Báo cáo | Thêm `bare?` (bỏ đường kẻ khi nằm trong đầu trang) |
| `ToolbarTrack` (`shared/ui`) | Mới | Mở đến, zoom Gantt | `label`, `children`; rãnh cho nhóm nút bật tắt, giữ `aria-pressed` |
| `ModuleFrame` | Sửa | Đầu trang | Thêm `tabs?` cho hàng tên view |
| `DaysLeft` (`projects`) | Mới | Hôm nay, Báo cáo, Chi tiết | `end`, `today`, `holidays`, `closed`; chưa tải ngày lễ thì để trống |
| `StatusPill`, `StatusField` | Sửa dáng | Mọi view (`StatusPill` thêm `weight?`) | Không gộp thành component mới |

## 9. Thay đổi hành vi (cần cập nhật BRD và `UI-DESIGN.md`)

1. Chi tiết không còn là drawer che màn khi đủ rộng; hỏi lưu khi bấm sang việc khác.
2. Danh sách ẩn bớt cột khi vùng bảng hẹp; nhãn tiếng Việt theo mục 13.
3. Hôm nay có bốn bộ lọc cần chú ý, card thành dòng bảng (TDY-02, 05, 06, 08).
4. Đầu trang có nút Thêm; cây có số việc đang mở.
5. Kanban thu cột trống.
6. Quy tắc nút, ô chọn, chữ trạng thái viết hoa (UIX-02, UIX-03, `UI-DESIGN.md` mục 2, 3, 5.1).

## 10. Thứ tự làm

Mỗi đợt có kế hoạch riêng, chạy được một mình, bạn xem rồi mới sang đợt sau.

| Đợt | Nội dung | Thấy gì |
|---|---|---|
| 1 | Nút, lựa chọn, trạng thái, tên view, rãnh, nhãn tiếng Việt | Mọi màn đổi dáng, chưa đổi cách dùng |
| 2 | `SidePanel`, hỏi lưu, ẩn cột theo bề rộng, Check-in trong Chi tiết | Chi tiết ghim bên phải |
| 3 | Hôm nay dạng bảng và bộ lọc; chuyển quy tắc hạn | Màn Hôm nay mới |
| 4 | Kanban, Lịch, nút Thêm, số ở cây | Các view Dự án xong |
| 5 | Báo cáo, Cài đặt, Mindmap, Notes | Toàn ứng dụng đồng bộ |

## 11. Kiểm chứng

- Test trước (TDD) cho mỗi hành vi đổi. Test cũ chỉ sửa ở chỗ hành vi đổi có chủ đích (mục 9).
- `SidePanel`: không đo được bề rộng thì là drawer, nên test cũ về bảng chi tiết vẫn đúng; thêm test cho chế độ ghim.
- Số bốn bộ lọc ở Hôm nay bằng Báo cáo trên cùng dữ liệu mẫu.
- 1280×800, mở chi tiết: không màn nào cuộn ngang cả trang; Danh sách không cuộn ngang trong khung.
- Chữ đạt 4,5:1, focus nhìn thấy, cả bốn theme; thêm test chặn `rounded-full` trên nút.
- `npm test`, `npm run build`, `npm run version:stamp` sau mỗi đợt; xem trên trình duyệt với API giả.

## 12. Rủi ro

| Rủi ro | Cách giảm |
|---|---|
| Khung chiếm chỗ ở laptop | Ẩn cột theo bề rộng; ngưỡng ghim 920px; ẩn được cây |
| Đổi nhiều test, dễ lọt lỗi | Chia đợt; đợt 1 không đổi hành vi |
| Hôm nay lệch Báo cáo | Một hàm tính dùng chung, test đối chiếu |
| Mất bản nháp khi bấm qua lại | Chặn ở một chỗ duy nhất, test từng đường đổi `item` |
| Push là lên production | Chỉ commit khi bạn yêu cầu, sau khi đã xem đợt đó |

Giới hạn Cloudflare: không thêm API. Hôm nay đọc check-in 7 ngày bằng lời gọi Báo cáo đang dùng. Không có migration.

## 13. Tên tiếng Việt (đã chốt)

Today → Hôm nay, Urgent → Gấp, Calendar → Lịch, Recurring → Lặp lại, Save → Lưu, Reset → Hoàn lại,
Assignee → Người phụ trách. Giữ: tên trạng thái, Gantt, Kanban, Excel, Mindmap, Folder mode, Dependency, Check-in.
Chỉ đổi chữ hiển thị; tên trong mã, URL, database và tên cột file Excel xuất ra không đổi.
