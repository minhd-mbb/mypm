# Biểu đồ trong Notes, vòng 5: nút Lên/Xuống, zoom trong khung, Textbox

Ngày 2026-12-15. Chủ dự án duyệt thiết kế ngắn trong chat (cùng ngày). Tiếp nối
[vòng 4](2026-12-15-notes-diagram-update-design.md).

## Mục tiêu

1. Di chuyển khung biểu đồ trong note bằng nút **Lên** và **Xuống** theo từng dòng, thay cho kéo-thả.
2. **Phóng to, 100%, Thu nhỏ** chỉ tác động lên các hình bên trong khung.
3. Công cụ **Textbox**: ô chữ tự do để ghi nhãn hoặc chú thích, có bảng nhỏ định dạng.

Không làm: kéo-thả khung, lưu mức zoom, nối đường vào textbox, chữ nhiều kiểu trong một ô.

## Cách làm

| Mục | Chọn | Lý do |
|---|---|---|
| Lên/Xuống | Hai nút ngay trước **Sửa biểu đồ**; mỗi lần dời một khối ngoài cùng (đúng một dòng ở cột số). Khóa ở đầu/cuối note. Giữ `Alt`+`↑`/`↓`. Bỏ `pointer events`, đường chỉ báo, `Esc` hủy kéo | Đơn giản, không cần cuộn tự động; dùng lại `moveTopLevel` |
| Zoom | Ba nút ở thanh khung, cả khi xem và sửa, gọi `zoomIn/zoomOut/zoomTo(1)` của React Flow; không lưu vào dữ liệu; giới hạn 0,25–2 | Là cách nhìn, không phải nội dung; không đổi schema |
| Textbox | Mảng tùy chọn `texts` trong `Diagram`; mỗi ô `{ id, x, y, w, text, bold?, italic?, underline?, ink?, size?, bg? }`; chiều cao tự theo chữ; nút **Textbox** trên thanh khung thêm ô ở giữa vùng nhìn (như các nút hình) | Cùng cơ chế với hình, biểu đồ cũ vẫn hợp lệ |
| Đậm, nhạt | Chỉ nút **Đậm** bật/tắt (tắt là chữ thường), chủ dự án chọn | Không thêm khái niệm mới |

## Dữ liệu và giới hạn

- `Textbox`: `w` 40–600, `x`,`y` như hình, chữ tối đa 200 ký tự (cho phép xuống dòng), tối đa 100 ô.
  Định dạng dùng lại `bold/italic/underline/ink/size`; `bg` là tên màu hoặc vắng (không màu).
- `texts` vắng khi rỗng, nên biểu đồ chưa dùng textbox lưu y như trước. Mã (`id`) không trùng với hình, đường.
- API dùng chung `parseDiagram` (chạy được trên Workers), không migration. Bản web cũ không lưu được biểu đồ có `texts`.

## Giao diện

- Bảng nhỏ của textbox: Đậm, Nghiêng, Gạch chân, Màu chữ, Giảm/Tăng cỡ chữ, Màu nền ô, Nhân bản, Xóa.
  Tái dùng `TextFormatActions` và `ColorAction` (module-local), không thêm component dùng chung.
- Kéo để dời (bám lưới 10), kéo mép phải để đổi rộng, bấm đúp để gõ; `Delete`, `Ctrl+D`, `Ctrl+Z` như hình.
- Textbox không có điểm nối.

## Cloudflare gói Free

Không thêm thư viện, không thêm bảng, API chỉ kiểm thêm một mảng nhỏ (tăng đáng kể không quá vài KB, vẫn trong trần 200 KB).

## Kiểm

Test trước: domain (parse, ops), `DiagramCanvas` (zoom, textbox), `DiagramBlock` (Lên/Xuống), DB (lưu/400); rồi thử trình duyệt trên database test local.
