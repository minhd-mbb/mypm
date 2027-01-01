# Rà soát và đề xuất thiết kế lại giao diện — 2027-01-01

Trạng thái: **chủ dự án chọn hướng C** (2027-01-01); thiết kế ở
[2027-01-01-ban-lam-viec-design.md](../../superpowers/specs/2027-01-01-ban-lam-viec-design.md). Thiết kế đã duyệt; chưa sửa mã ứng dụng.
Bản mẫu để so sánh: [2027-01-01-ba-huong.html](2027-01-01-ba-huong.html) (mở bằng trình duyệt; dữ liệu giả).
Prototype bấm được của hướng B và C: [2027-01-01-prototype-b-c.html](2027-01-01-prototype-b-c.html).

## 1. Đã làm gì

Dùng bốn skill `ui-ux-pro-max`, `oil-ui`, `dashboard-design`, `scrolltide-ui`. Xem ứng dụng trên bản chạy thử
với API giả, 1280×800, theme Sáng: Hôm nay, drawer chi tiết, Danh sách, Gantt, Kanban, Lịch, Lặp lại, Free mindmap,
Báo cáo, Notes, Cài đặt.

Chưa làm:

- `uicheck.mjs` của `scrolltide-ui` cần Playwright, dự án chưa có và tôi không cài thêm; thay bằng đoạn đo cỡ chữ,
  cỡ nút và tương phản chạy trong trình duyệt.
- Không nhờ agent khác review (cần bạn đồng ý), không dùng dịch vụ tạo ảnh.
- Gợi ý chung của `ui-ux-pro-max` (màu teal, font Plus Jakarta Sans) trái với quy tắc dự án nên không dùng.
- Chưa xem ba theme còn lại, điện thoại, thiết bị thật trong đợt này.

## 2. Đang tốt

- Token màu dùng thống nhất, có bốn theme.
- Danh sách, Gantt, Báo cáo, Notes, Cài đặt không có chữ nào dưới 4,5:1 ở theme Sáng.
- Mỗi màn có đúng một `h1`. Báo cáo cho thấy việc trễ rất rõ.

## 3. Vấn đề, xếp theo mức ảnh hưởng

| # | Vấn đề | Bằng chứng | Đề xuất |
|---|---|---|---|
| 1 | Hôm nay không cho biết việc cần chú ý | Cùng dữ liệu: Báo cáo có 16 việc quá hạn, 3 đến hạn hôm nay; Hôm nay chỉ hiện 4 việc đã đánh dấu, không có số nào | Dải "Cần chú ý" bấm vào được (đổi TDY-02) |
| 2 | Bộ chọn view là tám icon không chữ | Header module Dự án | Thêm chữ khi đủ rộng |
| 3 | Lựa chọn và nút lệnh trông giống nhau | Danh sách: bảy viên thuốc cùng kiểu, mức "Epic" đang chọn nổi như nút chính | Lựa chọn nằm trong rãnh, lệnh là nút |
| 4 | Trạng thái hiện ít nhất bốn kiểu | Pill chọn được, chữ hoa trơn kèm dãy T P D C H, pill nhỏ ở Báo cáo, vạch màu kèm icon ở Lịch | Một component `Status` nhiều cỡ |
| 5 | Nhãn trộn Anh – Việt | Today, Urgent, Save, Reset, Assignee, Folder mode cạnh Xóa, Mô tả | Thống nhất tiếng Việt, trừ thuật ngữ bạn muốn giữ |
| 6 | Ngày ở Hôm nay khó hiểu | Ngày nằm ngoài card; "(0)", "(-1)" không có chữ | Đưa vào card, ghi "Còn 2 ngày", "Trễ 1 ngày" |
| 7 | Kanban ở MyPM gần như trống | 2 thẻ, 4 cột trống, vẫn phải cuộn ngang | Thu cột trống thành dải hẹp; nhớ mức đang xem |
| 8 | Lịch quá dày | 88 chỗ chữ 11px; nhãn "ST" lặp ở phần lớn mục; ngày ngoài tháng tương phản 2,5:1 | Bỏ nhãn cấp cho Subtask, tăng tương phản ngày ngoài tháng |
| 9 | Cài đặt và thanh trái | Chọn theme bằng nút lệnh; bốn nút zoom luôn chiếm thanh trái | Thẻ chọn có xem trước; chuyển zoom vào menu tài khoản |

## 4. Thành phần dùng chung đề xuất

Theo `AGENTS.md`, component mới phải được bạn đồng ý trước khi dựng.

| Thành phần | Mới hay sửa | Dùng ở | Lý do |
|---|---|---|---|
| `Status` (pill, icon, ô bảng) | Gộp `StatusPill`, `StatusIcon`, `StatusField` | Mọi view | Vấn đề 4 |
| `TaskRow` | Mới | Hôm nay, Báo cáo, panel Today | Đã dùng từ ba nơi, đang dựng riêng |
| `SegmentedControl` kiểu rãnh cho thanh công cụ | Sửa kiểu `toolbar` | Danh sách, Gantt, Lịch, Lặp lại | Vấn đề 3 |
| `ViewSwitcher` có chữ | Sửa `ProjectsModule` | Header Dự án | Vấn đề 2 |
| `AttentionStrip` | Mới | Hôm nay | Vấn đề 1 |

## 5. Ba hướng

| | A. Gọn lại | B. Trung tâm hôm nay | C. Bàn làm việc |
|---|---|---|---|
| Thay đổi chính | Giữ khung; sửa vấn đề 1–6 | Hôm nay hai cột: việc đã đánh dấu, việc cần chú ý | Bảng phẳng, chi tiết ghim bên phải, nút bo 8px |
| Quy tắc nút ngày 13/12/2026 | Giữ | Giữ | Bỏ |
| Nghiệp vụ | Thêm dải số (TDY-02) | Đổi màn Hôm nay (TDY-02) | Đổi cả cách xem chi tiết |
| Phạm vi | Nhỏ đến vừa | Vừa | Lớn, đụng mọi màn |
| Rủi ro | Thấp | Vừa: thêm một nguồn số liệu phải khớp Báo cáo | Cao: sửa nhiều test và thói quen dùng |

**Đề xuất: A**, làm theo bốn đợt, mỗi đợt xem lại rồi mới làm tiếp:

1. Bộ chọn view có chữ; ngày và số ngày còn lại ở Hôm nay.
2. `Status` và kiểu rãnh cho thanh công cụ.
3. Dải "Cần chú ý". Quy tắc quá hạn đang ở `reports/domain/due.ts`, mà `reports` đã phụ thuộc `projects`, nên phải
   chuyển quy tắc sang `projects/domain` để hai màn dùng chung một cách tính.
4. Nhãn tiếng Việt, Kanban, Lịch.

Nếu sau đợt 3 bạn muốn Hôm nay làm được nhiều hơn thì tiến tiếp sang B.
