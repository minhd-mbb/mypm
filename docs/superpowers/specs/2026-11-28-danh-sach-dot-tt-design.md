# Thiết kế — Danh sách: dot trạng thái, bấm dòng, cột TT

| | |
|---|---|
| Ngày | 2026-11-28 |
| Yêu cầu | REQ-20261128-24 |
| Duyệt | Chủ dự án duyệt ngày 2026-11-28 |

Chỗ đánh dấu **(AI chọn)** chưa được bàn; xem lại khi duyệt.

## 1. Mục đích

Đổi trạng thái bằng một cú bấm ngay trên Danh sách, mở nhánh nhanh hơn, và có số thứ tự để dễ chỉ
vào một dòng khi trao đổi.

Ngoài phạm vi: bảng chi tiết (vẫn dùng ô chọn), các view khác, ID và key của object (mục 6).

## 2. Các phương án

| Việc | Đã cân nhắc | Chủ dự án chọn |
|---|---|---|
| Nút trạng thái | **A.** Dot trơn: gọn nhất, nhận bằng màu và vị trí. B. Dot có icon: đúng quy tắc không chỉ dùng màu, rối hơn. C. Dot đang chọn nở thành nhãn: đọc được chữ, các dot xê dịch | **A** (AI đề xuất B) |
| Tooltip | **A.** `@radix-ui/react-tooltip`: sẵn trễ 0, bàn phím, tự lật mép; thêm thư viện. B. Tự viết: phải tự lo các việc đó | **A**, đồng ý thêm thư viện |

## 3. Nút dot trạng thái (cột Trạng thái)

- Năm dot theo thứ tự cố định To Do, In Progress, Done, Cancelled, Pending; tô bằng màu viền của token
  trạng thái (như hình đã chọn).
- Dot của trạng thái hiện tại to hơn (20px so với 14px) và có vòng. Bấm một dot khác là đổi ngay;
  bấm dot hiện tại không làm gì.
- Rê chuột hoặc focus: tooltip hiện **ngay** (trễ 0) với tên trạng thái.
- Mục cha: chỉ To Do và Cancelled bấm được, giữ hộp xác nhận và hoàn tác như hiện nay. Dot không bấm
  được thì mờ, tooltip ghi thêm "tính từ cấp con". Dot đang tính vẫn có vòng, không mờ.
- Là nhóm nút tên "Trạng thái", mỗi nút có tên trạng thái và `aria-pressed`. Không dùng kiểu radio vì
  phím mũi tên sẽ đổi trạng thái ngoài ý muốn **(AI chọn)**.
- Vùng bấm tối thiểu 24px; trên cảm ứng 44px, cột rộng ra tương ứng **(AI chọn)**.
- Dưới 768px cột này vẫn ẩn như hiện nay.
- Chú giải ở Danh sách đổi sang dot để khớp với cột **(AI chọn)**.
- Hộp xác nhận dùng chung với ô chọn ở bảng chi tiết, không viết hai lần.

**Ngoại lệ tiếp cận:** người khó phân biệt màu chỉ còn dựa vào vị trí và tooltip. Ghi ngoại lệ này vào
`UI-DESIGN.md` 5.2, chỉ cho nhóm nút dot.

## 4. Cột Công việc

- Đổi tiêu đề "Tên" thành **Công việc**.
- Bấm vào chỗ trống của ô ở mục cha thì mở hoặc đóng cấp dưới. "Chỗ trống" là mọi chỗ trong ô trừ tên
  (vẫn mở chi tiết) và nút mũi tên **(AI chọn)**. Con trỏ đổi thành bàn tay. Mục không có con thì không
  có tác dụng. Trên điện thoại chạm cũng vậy. Bàn phím dùng nút mũi tên như cũ.

## 5. Cột TT

- Cột đầu tiên, tiêu đề **TT**, hiện ở mọi khổ màn hình **(AI chọn)**.
- Tính theo bảng đang hiển thị, không lưu vào dữ liệu. Space và Project để trống.
- Epic đánh `1, 2, 3` liên tiếp suốt bảng, theo các dòng đang hiện: đóng một Project thì các Epic phía
  sau được đánh lại.
- Cấp dưới nối số cha: Task `2.1`, Subtask `2.1.1`.
- Phạm vi nằm dưới cấp Epic (một Task hoặc Subtask): dòng gốc là `1`, con là `1.1`.
- Quy tắc là hàm thuần trong `domain/`.

## 6. Đã chốt cho phần sau (ID và key, REQ-20261128-25, chưa thiết kế xong)

- **ID:** số duy nhất toàn ứng dụng, từ Space đến Subtask, không tái sử dụng, không hiển thị trên giao
  diện; được phép xuất hiện trong liên kết trực tiếp, dự kiến `<domain>/projects/<id>`.
- **Key:** để người dùng trao đổi, dạng `ABC-XYZ-2-3-1`. Space key và Project key gồm chữ A–Z, tối đa 8
  ký tự, duy nhất; Epic trở xuống lấy số lớn nhất đã cấp rồi cộng một. Không tái sử dụng. Chỉ hiện ở
  bảng chi tiết. Đổi cha thì mục và mọi cấp dưới nhận key mới.

- **URL (chốt ngày 2026-11-28):** giữ chuỗi mã hiện tại (`s1-p1-e1`) và `?scope`, `?item`. ID số là thêm
  một cách nhận dạng, dùng cho liên kết trực tiếp và thao tác thẳng tới object; không thay mã cũ.

## 7. Component, kiểm thử, tài liệu

- `Tooltip` mới trong `shared/ui/`: `content`, `children` (một phần tử focus được), `side` mặc định
  trên; trễ 0.
- Riêng module Dự án: `StatusDots`.
- Test trước: đổi trạng thái bằng dot, giới hạn ở mục cha, tooltip, bấm chỗ trống, đánh số TT.
- Kiểm trên trình duyệt: 375px, 768px, 1366px, sáng và tối.
- Cập nhật `BRD_myPM.md` 3.4, `UI-DESIGN.md` (5.0, 5.2, 6), `TRACEABILITY.md`, `CHANGE_LOGS.md`,
  `version.json`.
