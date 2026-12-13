# Thiết kế: nút view chỉ còn icon, đường kẻ cây thư mục

Ngày 2026-12-13. Trạng thái: Chủ dự án đã duyệt.

## Mục đích

Thanh chọn view gọn hơn. Cấp cha con ở Danh sách, Gantt và cây bên trái nhìn ra ngay bằng đường nối, như hình chủ
dự án gửi (cây thư mục đường chấm, dấu `+` và `−`).

## 1. Thanh chọn view trên cùng

- Mỗi nút chỉ còn icon, mọi cỡ màn hình có thanh này. View đang mở vẫn nổi nền.
- Trỏ hoặc focus hiện `Tooltip` dùng chung (đã hiện ngay, không trễ), đặt phía dưới nút. Bỏ `title` của trình duyệt
  để không hiện hai nhãn.
- Thanh dưới cùng trên điện thoại giữ icon và chữ (không có hover).

## 2. Đường kẻ cây

```
 STT  ⬚   Công việc
      ⬚   − PROJECT Cổng khách hàng
  1   ⬚   ├┈ + EPIC Đăng ký tài khoản
  2   ⬚   ├┈ − EPIC Bảng điều khiển
  2.1 ⬚   │   ├┈ + TASK Khảo sát
  2.2     │   └┈── SUBTASK Họp
  3   ⬚   └┈ + EPIC Thanh toán
```

- Đường chấm mảnh, màu chữ phụ, theo theme. Nhánh cuối cùng kết thúc ở góc.
- Mục mở, đóng được có dấu `+` (đang đóng) hoặc `−` (đang mở) ngay trên đường; là nút bấm, có tên đọc "Mở nhánh",
  "Đóng nhánh". Cây bên trái thay mũi tên bằng dấu này. Bấm chỗ trống ở ô tên vẫn mở, đóng như cũ.
- Không thêm icon thư mục; nhãn cấp và chấm màu giữ nguyên.
- Đường vẽ theo các dòng đang hiện (sau lọc).
- Folder mode của Danh sách chỉ có một cấp nên không kẻ đường, giữ như hiện nay.

## 3. Cột khoanh

- Danh sách: cột hẹp riêng ngay bên phải cột Số thứ tự. Mục không có cấp dưới để trống.
- Gantt không có cột Số thứ tự: cột khoanh nằm ở mép trái khung Tên, trước cây.
- Cách khoanh, khung bao và tay nắm đổi thứ tự không đổi.

## Cách làm

| Cách | Được | Mất |
|---|---|---|
| A. Component dùng chung `TreeGuides` vẽ bằng CSS, nhận vị trí của dòng trong cây (chọn) | Một kiểu cho cả bảng phẳng (Danh sách, Gantt) và cây lồng (bên trái) | Phải tính với mỗi dòng: cấp cha nào còn dòng phía dưới |
| B. Viền CSS trên danh sách lồng nhau | Ít mã | Chỉ dùng được cho cây bên trái; Danh sách và Gantt là bảng phẳng |

`TreeGuides` là component mới trong `shared/ui/`: nhận `rails` (mỗi cấp cha có còn kẻ tiếp không), `last`, `open`
(`undefined` khi không mở được) và `onToggle`. Phần tính `rails`, `last` từ danh sách dòng là hàm thuần có test.

## Ngoài phạm vi

Mindmap, Today, Recurring, Excel, Kanban. Không đổi database hay API.
