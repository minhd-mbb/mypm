# Cập nhật biểu đồ trong Notes — thiết kế ngắn

Ngày 2026-12-15. Duyệt bởi chủ dự án cùng ngày ("Duyệt thiết kế"). Cập nhật cho
[thiết kế biểu đồ](2026-12-15-notes-diagram-design.md); chưa phát hành nên đổi dữ liệu không ảnh hưởng dữ liệu thật.

## 1. Mục tiêu

Bốn yêu cầu của chủ dự án:

1. Khung biểu đồ có viền là đường kẻ mờ nét đứt, mặc định không có màu nền, có nút chọn vài màu nền.
2. Nút gần nút **Sửa biểu đồ** để di chuyển vị trí khung trong nội dung note.
3. Đường nối giữa hai hình là đường cong mềm, không chạy đè lên hình.
4. Bảng nhỏ của hình chỉnh định dạng chữ: đậm, nghiêng, gạch chân, màu chữ, tăng và giảm cỡ chữ.

Không làm: định dạng chữ cho từng đoạn bôi đen; định dạng nhãn đường nối; đổi đường thẳng rời thành cong; thả khung
vào trong bảng hoặc danh sách.

## 2. Hướng chọn (các điểm tôi tự quyết, chủ dự án đã duyệt)

| Điểm | Chọn | Vì sao |
|---|---|---|
| Di chuyển khung | Nút tay nắm, kéo bằng chuột con trỏ (tự xử lý bằng sự kiện con trỏ), thêm `Alt+↑/↓` khi nút đang được chọn | Khối biểu đồ đã chặn mọi sự kiện của trình soạn nên kéo thả HTML5 của ProseMirror không dùng được; tự xử lý thì thêm được đường chỉ báo và là một bước hoàn tác |
| Đường nối | `getBezierPath` của React Flow, đi ra vuông góc với cạnh hình | Có sẵn, không thêm thư viện; hướng ra theo vị trí điểm nối nên đường tránh hình |
| Định dạng chữ | Áp cho toàn bộ chữ của hình | Chữ trong hình là một ô gõ thường, không phải trình soạn có định dạng từng đoạn |
| Cỡ chữ | Bước 2 px, 10–32, mặc định 14 | Đủ dùng, kiểm được bằng số |
| Dữ liệu | Trường mới đều **tùy chọn** (vắng = mặc định) | Biểu đồ đã lưu trước đó vẫn mở được, không cần migration |

## 3. Dữ liệu

Trong `Diagram`: `bg?: DiagramColor` (màu nền khung; vắng là không màu).
Trong `Shape`: `bold?: true`, `italic?: true`, `underline?: true`, `ink?: DiagramColor`, `size?: 10..32` (số nguyên chẵn).
Vắng có nghĩa là mặc định; đặt về mặc định thì **xóa trường** để dữ liệu gọn. `parseDiagram` vẫn kiểm chặt: trường lạ bị
từ chối, trường mới sai kiểu hoặc ngoài khoảng bị từ chối. Server dùng chung `parseDiagram` nên không đổi API.

## 4. Giao diện

- **Khung**: viền `border-dashed` màu đường kẻ mờ; khi sửa hoặc đang chọn viền dùng màu focus (vẫn nét đứt). Nền theo
  `bg`, dùng nền nhạt cùng cách pha màu như nền hình để đổi đúng theo 4 theme.
- **Thanh khung**: nút **Màu nền khung** (chế độ sửa, hộp màu có "Không màu"); nút **Di chuyển biểu đồ** ngay cạnh
  **Sửa biểu đồ**, và vẫn đứng ở đầu nhóm nút bên phải khi đang sửa.
- **Di chuyển**: kéo nút, hiện đường chỉ báo giữa hai khối ngoài cùng, thả thì khung nhảy tới đó (một bước hoàn tác,
  khối giữ nguyên chọn). `Alt+↑/↓` khi nút có focus dời một khối. Không tự cuộn khi kéo sát mép (note dài thì kéo
  từng đoạn hoặc dùng bàn phím).
- **Bảng nhỏ của hình**: thêm hàng thứ hai "Định dạng chữ" dưới hàng hiện có: **Đậm**, **Nghiêng**, **Gạch chân**,
  **Màu chữ**, **Giảm cỡ chữ**, **Tăng cỡ chữ** (khóa ở 10 và 32).
- **Đường nối**: cong, nhãn đặt ở điểm giữa của đường cong, mũi tên theo hướng đường cong tại đầu.

## 5. Giới hạn Cloudflare gói Free

Không thêm endpoint, kết nối, subrequest. CPU kiểm thêm là vài kiểm tra trường cho mỗi hình, vẫn tuyến tính; trần
nội dung 200 KB không đổi (mỗi hình thêm tối đa khoảng 70 byte).

## 6. Cách kiểm

Test đơn vị cho dữ liệu, phép sửa, tìm chỗ thả, di chuyển khối (trình soạn thật), hàng định dạng, đường cong; test
database cho dữ liệu mới. Trình duyệt thật (database test): từng yêu cầu, 4 theme, zoom 100% và 125%.
