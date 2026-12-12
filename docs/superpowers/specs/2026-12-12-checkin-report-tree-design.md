# Báo cáo check-in: lọc theo cây, mức hiển thị, hình bao — thiết kế

Ngày 2026-12-12. Trạng thái: **đã duyệt** (2026-12-12). REQ-20261212-01. Bổ sung
[thiết kế báo cáo check-in](2026-12-05-checkin-report-design.md).

## 1. Mục đích

Thống kê check-in theo đúng node cần kiểm tra, và phân biệt ô có check-in trực tiếp với ô chỉ cộng dồn.

## 2. Phương án

Dùng lại cây của module Dự án (xuất qua `index.ts`) thay vì viết cây riêng cho Báo cáo: hai nơi không lệch
nhau. Lọc ngay trên trình duyệt; không đổi API, không migration.

## 3. Cây bên trái

- Cùng cây với Danh sách, Mindmap (MyPM → Space → Project → Epic), không có nút thêm Space; trên điện thoại
  nằm trong menu; kéo đổi bề rộng được.
- Node đang chọn nằm trên URL (`scope=<mã>`), giữ khi đổi kỳ. Mã không có trong cây thì coi như tất cả.
  Không đổi phạm vi đã nhớ của module Dự án.
- Bảng, ba con số, hàng Tổng, nhật ký chỉ tính node đó và cấp dưới. Bảng bắt đầu từ node được chọn.
  Chọn node khác thì hết lọc nhật ký.
- Giới hạn 1000 lần mỗi kỳ tính trên toàn bộ, trước khi lọc theo node.

## 4. Mức hiển thị

| Node được chọn | Bảng |
|---|---|
| Epic | tới Subtask, mở sẵn |
| Project, Space, tất cả | tới Task; check-in của Subtask vẫn cộng vào Task và có trong nhật ký |

Đóng mở nhánh vẫn dùng được và giữ khi đổi kỳ.

## 5. Hình bao

- Theo từng ô (công việc × ngày): có check-in trực tiếp của mục trong ngày đó thì số nằm trong hình tròn nền
  nhạt, **không viền** (đang lọc theo ô: nền `primary`). Số vẫn là tổng của mục và cấp dưới.
- Ô chỉ cộng từ cấp dưới: số trơn, vẫn bấm được để lọc.
- Cột Tổng, hàng Tổng: số trơn như cũ.
