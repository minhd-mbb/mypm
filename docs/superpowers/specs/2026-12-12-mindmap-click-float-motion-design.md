# Mindmap: bấm node để mở nhánh; float message trượt từ mép phải — thiết kế

Ngày 2026-12-12. Trạng thái: **đã duyệt** (2026-12-12). REQ-20261212-03, -04.

## 1. Mindmap

- Bấm vào node: mở cấp ngay dưới, kể cả sâu hơn mức ở "Mở đến". Bấm lại không đóng (đóng bằng nút −). Không còn mở
  bảng chi tiết. Bấm chữ tên vẫn sửa tại chỗ.
- Nút bút (`Pencil`) dưới nút đóng/mở: hiện khi trỏ vào node hoặc focus; cảm ứng: hiện ở node đang chọn. Mở bảng chi tiết.
- "Mở đến": làm sáng nút ứng với cấp sâu nhất đang hiện. Đóng nhánh sâu thì nút sáng đổi theo.

Phương án khác đã bỏ: lưu "mức đang chọn" thành trạng thái riêng — sẽ lệch khi đóng mở từng nhánh.

## 2. Float message

Hiệu ứng trượt đã có nhưng bị tắt khi máy bật giảm chuyển động (Windows tắt "Animation effects"). Chủ dự án chọn:
float message **luôn trượt** vào từ mép phải và ra về mép phải, kể cả khi giảm chuyển động. Hiệu ứng khác giữ nguyên
quy tắc cũ. Cách khác (bật hiệu ứng trong Windows) không giúp thiết bị khác.
