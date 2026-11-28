# Thiết kế: lọc theo trạng thái, Urgent và tên database ở thanh trạng thái

Ngày 2026-11-28. Trạng thái: **đã duyệt** (có chỉnh: cấp cha mờ, không in nghiêng). Yêu cầu: REQ-20261128-29 (lọc), REQ-20261128-30
(thanh trạng thái). Chữ **(AI chọn)** đánh dấu điểm AI tự quyết, cần xem khi duyệt.

## 1. Mục đích

- Chỉ xem việc theo trạng thái và cờ Urgent ở cả bốn view mà vẫn biết việc đó nằm ở đâu.
- Nhìn thanh trạng thái là biết ứng dụng đang dùng database nào.

## 2. Phương án hiển thị khi lọc

| Cách | Hiển thị | Đánh đổi |
|---|---|---|
| **A (đã chọn)** | Mục khớp kèm các cấp cha làm mờ; nhánh có mục khớp tự mở | Thấy cả dòng không khớp (cấp cha) |
| B | Chỉ mục khớp, xếp phẳng | Mất cấp cha con; Mindmap không vẽ được |
| C | Giữ cây đang mở, ẩn dòng không khớp | Mục khớp nằm dưới cha không khớp bị ẩn theo |

> Cách mở nhánh khi lọc và độ mờ của mục khớp đã đổi, xem
> [lọc giữ đóng mở](2026-11-28-nho-dong-mo-design.md).

## 3. Bộ lọc

- Bấm badge ở hàng chú giải để bật, bấm lần nữa để tắt. Chọn được nhiều trạng thái và Urgent.
- Mục **khớp** khi: thuộc một trong các trạng thái đã chọn (không chọn trạng thái nào thì mọi trạng thái đều
  được), **và** nếu bật Urgent thì chính mục đó đang Urgent **(AI chọn)**.
- Trạng thái mục cha là trạng thái đang hiển thị (tính từ cấp con). Cha chỉ có con Urgent mà bản thân không
  Urgent thì không khớp, chỉ hiện như cấp cha.
- Nút icon **Bỏ lọc** (`RotateCcw`, có tooltip) cuối hàng chú giải; vô hiệu khi chưa lọc.
- Một bộ lọc dùng chung cho bốn view, giữ khi đổi view và đổi phạm vi; tải lại trang thì mất **(AI chọn)**.
- Ngày, số ngày, tiến độ, số mục Urgent của cha vẫn tính trên **toàn bộ** cấp con. Thanh bên không bị lọc.
- Đổi trạng thái làm một mục không còn khớp thì mục ẩn **ngay** **(AI chọn)**. Bảng chi tiết đang mở vẫn giữ.
- Không có mục nào khớp trong phạm vi: "Không có mục nào khớp bộ lọc" kèm nút **Bỏ lọc**; hàng chú giải vẫn
  hiện.

Badge đang chọn có viền và nền khác, kèm `aria-pressed`; không chỉ phân biệt bằng màu. Trên cảm ứng vùng chạm
cao tối thiểu 44px.

## 4. Từng view

| View | Khi đang lọc |
|---|---|
| Danh sách | Cấp cha không khớp: chữ cả dòng mờ, nút vẫn dùng được. Cột TT đánh số theo bảng đang hiện |
| Gantt | Cấp cha không khớp: thanh chỉ còn viền đứt, mờ; tên mờ; vẫn kéo được. Khung thời gian không đổi |
| Lịch tháng | Chỉ sự kiện khớp ở cấp đang chọn, không thêm cấp cha |
| Mindmap | Cấp cha không khớp: nút viền đứt, chữ mờ. **Thêm hàng chú giải** (hiện chưa có) **(AI chọn)** |

Cách mở nhánh khi lọc **(AI chọn)**:

- Nhánh có mục khớp bên trong thì tự mở; mục khớp không có cấp dưới nào khớp thì không có nút mở.
- Vẫn đóng, mở và dùng "Mở đến" được. Lựa chọn này chỉ áp dụng khi đang lọc, đổi bộ lọc thì đặt lại; bỏ lọc
  trở về đúng cách mở trước đó.
- Gốc của phạm vi đang xem luôn hiện khi có ít nhất một mục khớp bên trong.

Kéo thả khi đang lọc giữ nguyên quy tắc: dời mục cha thì cả nhánh dời, gồm mục đang ẩn.

## 5. Thanh trạng thái

- Chỉ hiện **tên database**, không kiểm tra hay hiện tình trạng kết nối (chủ dự án bỏ).
- Chuyển `DB: local` sang bên phải, ngay cạnh số phiên bản: `DB: local · MyPM · Build …` **(AI chọn)**.
- Trạng thái lưu (`Đã lưu`, `Chưa lưu được`…) giữ ở bên trái.
- Không hỏi được API thì không hiện tên database, như hiện nay.

## 6. Mã nguồn **(AI chọn)**

| Phần | Nội dung |
|---|---|
| `domain/filter.ts` | Quy tắc khớp; từ cây và gốc phạm vi ra tập mục khớp và mục cấp cha |
| `store/ui.ts` | Bộ lọc (không lưu xuống trình duyệt) |
| `views/useOutline.ts` | Ẩn dòng và tự mở nhánh khi lọc, dùng chung Danh sách, Gantt, Mindmap |
| `components/common.tsx` | `StatusLegend` thêm nút lọc và nút Bỏ lọc |
| `shared/ui/VersionFooter.tsx` | Thêm tham số cho nội dung cạnh số phiên bản |

Không thêm thư viện, không đổi API và database; lọc chạy ở trình duyệt nên không thêm tải cho Cloudflare.

## 7. Kiểm thử

- Vitest: quy tắc khớp và cấp cha; bật, tắt, nhiều trạng thái, Urgent; Bỏ lọc.
- React Testing Library: Danh sách (dòng hiện, dòng mờ, tự mở, trạng thái rỗng), Gantt, thanh trạng thái.
- Trình duyệt: bốn view, sáng và tối, 375px và 1366px.

## 8. Ngoài phạm vi

Lọc theo tên, ngày, cấp; lưu bộ lọc; đưa bộ lọc lên URL. Quy tắc sửa ngày mục cha có
[thiết kế riêng](2026-11-28-ngay-muc-cha-design.md).
