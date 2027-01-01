# UI/UX Modernization — Kế hoạch thực hiện

**Spec:** [DESIGN_SYSTEM.md](../../ui-ux/DESIGN_SYSTEM.md), [IMPLEMENTATION_PLAN.md](../../ui-ux/IMPLEMENTATION_PLAN.md),
[REVIEW_AND_PRIORITIES.md](../../ui-ux/REVIEW_AND_PRIORITIES.md), [UI_UX_AUDIT.md](../../ui-ux/UI_UX_AUDIT.md).
Chủ dự án đã yêu cầu thực hiện (2027-01-01). Làm trong phiên, trên `main`, không commit.

**Cách làm:** thay đổi hành vi thì viết test trước. Thay đổi thuần CSS (bề rộng, độ rộng dòng, màu nền) kiểm bằng
số đo trên trình duyệt, không viết test so tên class.

## Ràng buộc chung

- Giữ 4 theme; token mới phải khai đủ 4 theme.
- Giữ nút viên thuốc, IN HOA; không đổi font, ngôn ngữ nhãn, hành vi lưu.
- Không đổi API, database, đăng nhập, quyền, tham số URL, khóa localStorage, `DateInput`, thuộc tính `data-*`.
- Không thêm thư viện, không thêm component dùng chung mới.

## Đợt và việc

| Đợt | Việc | File chính | Kiểm |
|---|---|---|---|
| 1 | Lệnh seed chỉ hiện khi DB là `local` | `SettingsModule.tsx` | test |
| 1 | Lịch: icon trạng thái ở Tháng và Tuần | `CalendarView.tsx` | test |
| 1 | Recurring ở gốc: báo số việc gán Project đang không hiện | `RecurringView.tsx` | test |
| 1 | Excel: ellipsis, cột Công việc mặc định rộng hơn | `SheetView.tsx`, `domain/sheetColumns.ts` (chỉ hằng số trình bày) | test |
| 1 | Gantt: phím Space mở Chi tiết | `GanttView.tsx` | test |
| 1 | Không còn chữ dưới 11px | `common.tsx` | test quét mã |
| 1 | Grey Paper: màu chữ trạng thái đạt 4,5:1 | `tokens.css` | test tương phản |
| 1 | Màn đăng nhập không hiện trạng thái lưu | `App.tsx` | test |
| 2 | Token viền ô nhập đạt 3:1; `.field` và vòng focus theo token | `tokens.css`, `index.css` | test tương phản |
| 2 | Đổi class màu thô trung tính sang token ở view và bảng trượt | view, panel của Dự án | test quét mã |
| 3 | `title=` có nội dung trợ giúp → `Tooltip` hoặc chữ cho trình đọc màn hình | Lịch, Gantt, MapList, ObjectActions, Today, báo cáo | test |
| 3 | Mỗi route có một `h1`; liên kết "Bỏ qua tới nội dung" | `ModuleFrame.tsx`, `App.tsx` | test |
| 3 | Nút Save của bảng Thêm mới nằm ở chân `Drawer` | `CreatePanel.tsx` | test |
| 3 | Mô tả tự xuống dòng khi hiển thị, dữ liệu vẫn một dòng (UX-015) | `DetailPanel.tsx`, `CreatePanel.tsx` | test |
| 4 | Danh sách: thu cột phụ để tên đủ chỗ ở 1280px, không ẩn, gộp cột | `ListView.tsx` | test, đo |
| 5 | Notes: đoạn chữ tối đa 48rem; bảng, biểu đồ giữ nguyên | `editor.css` | đo |
| 6 | Đăng nhập dùng logo ứng dụng | `LoginPage.tsx` | test |
| 6 | Kanban: nói đang xem cấp nào | `KanbanView.tsx` | test |
| 6 | Báo cáo hạn: ngăn nhóm chip, giữ thứ tự | `DueReportView.tsx` | test |
| 6 | Lịch: tiêu đề viết hoa đầu, nút điều hướng cùng kiểu nút ứng dụng | `index.css` | xem |
| 6 | Phân lớp nền Sáng, viền Tối; canh cột Cài đặt | `tokens.css`, trang Cài đặt | test tương phản, xem |

## Không làm

Điện thoại (UX-007–010, cần duyệt riêng) · UX-001 (chưa tái hiện trên máy thật) · gộp hoặc ẩn cột · thống nhất
ngôn ngữ nhãn (DO-09) · `brd/notes-design-kit/` · `styles/uiux-additions.css` (mẫu tích hợp, token của nó được
thay bằng token trong `tokens.css`).

## Trọng tâm rà soát

1. Hết phiên giữa chừng khi đang có thay đổi chưa lưu vẫn phải thấy trạng thái.
2. Người đã tự kéo cột Excel giữ nguyên bề rộng.
3. Kéo thả Gantt, Lịch không bị gợi ý nổi cản.
4. Enter ở ô Mô tả của bảng Thêm mới vẫn lưu như trước.
5. Theme Pastel Brown, Grey Paper không mất màu khi bỏ class thô.
