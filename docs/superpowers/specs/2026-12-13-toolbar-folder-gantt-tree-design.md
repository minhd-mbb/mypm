# Thiết kế: nút thanh công cụ, Folder mode, cây của Gantt

Ngày 2026-12-13. Chủ dự án đã duyệt.

## Nút thanh công cụ
Mọi nút hai bên thanh công cụ của các view theo cỡ và kiểu chip lọc trạng thái (component dùng chung
`ToolbarButton`); nút đang chọn có viền và nền sáng; Save giữ màu chính. Thanh chọn view không đổi.

## Folder mode (Danh sách)
- Nút bật tắt, nhớ trên trình duyệt. Chỉ hiện các mục ngay dưới node đang chọn (MyPM: các Space).
- Bấm chỗ trống của dòng thì đi vào mục (kể cả chưa có con; Subtask không vào). Bấm tên vẫn mở Chi tiết.
- Nút "Lên một cấp", nút thêm cấp dưới của node đang đứng; cây bên trái mở tới Task.
- "Mở đến" và nút khoanh ẩn. Lọc, sort, Xuất Excel theo các dòng đang thấy.

## Cây của Gantt
- Bề rộng tự vừa nội dung đang hiện, tối đa nửa khung; kéo thì giữ, bấm đúp mép kéo về tự động.
- Nút khoanh nhánh thay mũi tên; đang khoanh thì chỉ dòng trong khung vẽ thanh.
- Bấm chỗ trống của dòng bên cây để đóng/mở; biểu đồ giữ thao tác cũ.
- "Mở đến" sáng ở cấp đang mở (Gantt và Danh sách); đóng/mở riêng từng nhánh thì không nút nào sáng.
