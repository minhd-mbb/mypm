# Thiết kế: nút chung và icon Phosphor, view Today, zoom và toàn màn hình, theme Pastel Brown, form chi tiết

Ngày 2026-12-13. Chủ dự án đã duyệt.

## 1. Nút và icon
- Mọi nút bỏ viền, dạng viên thuốc, nền nhạt; nút chính nền đậm. Chữ IN HOA đậm, icon nằm bên phải chữ. Nút chỉ có
  icon thì tròn, không viền. Nút chọn và chip lọc cùng dạng, đang chọn thì nền màu nhấn (không còn viền).
- Không tính là nút: ô trong bảng, dòng cây, tên mục bấm được, ô nhập.
- Đổi toàn bộ icon sang `@phosphor-icons/react` (chủ dự án yêu cầu), bỏ `lucide-react`.
- Ghi quy định vào `AGENTS.md`, `UI-DESIGN.md`, `docs/COMPONENTS.md`.

## 2. View Today
- Mỗi mục là một card, nội dung chính là mục được gắn Today.
- Mục có cấp dưới: nút mở cây ngay trong card (bấm chỗ trống ở đầu card cũng được), mặc định đóng, nhớ trên trình
  duyệt. Dòng con gồm nhãn cấp, tên (mở Chi tiết), trạng thái, check-in.
- Nút Check-in ở card và ở từng dòng con, dùng popup và lịch sử check-in có sẵn; người chỉ xem không thấy.
- Kéo thả đổi thứ tự ưu tiên (chuột, cảm ứng, phím mũi tên ở tay nắm). Thứ tự riêng từng người, lưu ở database
  (`today_marks.position`). Dấu mới xuống cuối; mục Done, Cancelled hiện ở cuối. Cột Today ở Kanban hiện cùng thứ tự.

## 3. Kanban
Khung ngoài của cột Today có nền tối ở mọi theme; nền cột card và các card giữ nguyên.

## 4. Zoom và toàn màn hình
- Bốn nút ở thanh bên trái ngay trên avatar: phóng to, về 100%, thu nhỏ, toàn màn hình. Điện thoại: trong menu.
- Mức 80, 90, 100, 110, 125, 150%. Nhớ trong localStorage.
- Toàn màn hình dùng Fullscreen API (thoát bằng Esc hoặc bấm lại). Trình duyệt không cho tự bật khi tải trang: nếu
  lần trước đang bật thì bật lại ở cú bấm đầu tiên. Máy không hỗ trợ thì ẩn nút.

## 5. Theme
Tokyo Night thành **Pastel Brown** tông mocha: nền nâu tối, chữ kem, nút nâu pastel. Giữ id `tokyo` để lựa chọn đã
lưu vẫn đúng. Màu trạng thái vẫn phân biệt được và đủ tương phản.

## 6. Form chi tiết
- Ô nhập, ô chọn trong bảng Chi tiết, bảng thêm mới và Chi tiết công việc lặp lại: cao và cỡ chữ tăng 50%
  (khoảng 30px thành 45px, 14px thành 21px). Nhãn giữ nguyên.
- Mô tả: ô một dòng, tối đa 256 ký tự, ở mọi nơi sửa được (kể cả view Excel).
- Migration 0016 gộp dòng và **cắt mô tả cũ còn 256 ký tự** (mục và công việc lặp lại), thêm ràng buộc độ dài.
  Phần bị cắt mất hẳn, rollback không lấy lại được: sao lưu Supabase trước khi migrate.

## Các phương án đã cân nhắc
- Zoom bằng CSS `zoom` ở gốc trang (chọn): phóng cả phần tính theo px, giống zoom trình duyệt; rủi ro là kéo thả lệch
  nên phải kiểm ở Gantt, Lịch, Kanban, Mindmap. Đổi cỡ chữ gốc (bỏ): phần theo px không đổi.
- Kiểu nút: viền như hình mẫu, chữ thường (chủ dự án chọn nền nhạt, không viền, IN HOA).

## Thứ tự làm
Nút và icon, theme, form, zoom, Kanban, Today.

## Chỉnh sau khi xem bản dựng (2026-12-13)

- Ô nhập trong form trở về cỡ thường (bỏ phần tăng 50%).
- Ô chọn (dropdown), kể cả Trạng thái, cùng dạng viên thuốc với nút.
- Kanban: khung ngoài cột Today như các cột khác; khung chứa card đậm hơn các cột khác.
- Gantt: cột Tên rộng cố định, bấm đúp mép kéo để đặt vừa nội dung.
