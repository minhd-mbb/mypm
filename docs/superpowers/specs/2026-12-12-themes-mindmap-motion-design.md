# Thiết kế: hai theme mới và hiệu ứng mở, đóng nhánh Mindmap

Ngày 2026-12-12. REQ-20261212-05, REQ-20261212-06. Chủ dự án đã duyệt.

## Mục tiêu

1. Thêm theme Tokyo Night và Grey Paper, cùng Sáng và Tối thành 4 theme.
2. Mindmap: bấm node để mở hoặc đóng node con, có chuyển động để người dùng theo được.

## Theme (REQ-20261212-05)

- Nút ở góc phải header xoay vòng: Sáng → Tối → Tokyo Night → Grey Paper → Sáng. Icon là theme sẽ chuyển tới
  (`Sun`, `Moon`, `MoonStar`, `Newspaper`), tooltip "Chuyển sang giao diện {tên}".
- Cài đặt → Giao diện có 4 nút chọn thẳng.
- Người đang dùng Sáng hoặc Tối giữ nguyên. Lần đầu theo sáng, tối của máy.
- Tokyo Night dựa trên Tối, Grey Paper dựa trên Sáng. Theme mới chỉ đè biến màu (token và bảng màu Tailwind)
  trên `html[data-theme]`; không sửa màu trong màn hình.
- Grey Paper: nền trắng và pastel (trạng thái, loại mục, Urgent) đều ngả xám. Badge lock giữ cam.
- Chữ trên nền đạt tương phản tối thiểu 4,5:1.

## Mindmap (REQ-20261212-06)

- Bấm node: mở cấp ngay dưới; bấm lần nữa đóng lại (thay quy tắc "bấm lại không đóng" của REQ-20261212-03).
  Nút bút, nút +, sửa tên và nút gốc MyPM không làm mở, đóng.
- Chuyển động 400ms (0,5x): node mới trượt ra từ node cha và rõ dần; node đóng thu về node cha và mờ dần; node còn
  lại dịch chuyển mượt; đường nối đi theo. Áp dụng cho bấm node, nút +/− và "Mở đến".
- Luôn chạy, kể cả khi máy bật giảm chuyển động.

## Phương án cho chuyển động

| Phương án | Đánh đổi |
|---|---|
| Nội suy vị trí theo khung hình (chọn) | Đường nối đi theo node, không thêm thư viện |
| CSS transition | Ít mã, đường nối nhảy giật |
| Thư viện hiệu ứng | Thêm phụ thuộc, không cần |

## Ngoài phạm vi

API, database, thư viện mới, theme tùy biến.
