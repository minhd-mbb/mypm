# Thiết kế: cây tới Task ở Kanban, cột Excel co giãn và sort, file Gantt, hỏi trước khi xuất

Ngày 2026-12-13. REQ-20261213-06 đến -09. Chủ dự án đã duyệt. Chỉ giao diện.

- **Kanban:** cây bên trái mở tới Task (riêng view này); Task không có nút lock; Epic mặc định đóng, trừ cấp trên
  của node đang chọn.
- **Excel:** cột theo tỷ lệ, vừa khung; chữ 11–14px theo bề rộng; hẹp hơn 900px mới cuộn ngang. Kéo mép cột (cột
  bên phải bù lại), nhớ trên trình duyệt, bấm đúp về mặc định. Sort như Danh sách (cùng cột, tăng → giảm → bỏ, trong
  nhóm cùng cha), nhớ riêng; thứ tự chỉ tính lại khi bấm tiêu đề, đổi node hoặc dữ liệu đã lưu đổi.
- **File Gantt:** không quá 31 ngày chia cột theo ngày, dài hơn theo tuần; thêm 7 ngày trống phía trước. Theo ngày:
  ô tiêu đề thứ Bảy, Chủ Nhật, ngày lễ nền vàng nhạt, hôm nay nền tím nhạt. Nền dòng: Space, Project xanh nhạt; Epic
  vàng nhạt; Task xám nhạt; Subtask và dòng không có ngày không màu. Một ngày: tô một ô.
- **Xác nhận:** Xuất Excel hỏi trước.
- Ngày lễ lấy từ màn hình quản lý ngày lễ (thiết kế riêng, chờ duyệt); chưa có thì tập ngày lễ rỗng.
