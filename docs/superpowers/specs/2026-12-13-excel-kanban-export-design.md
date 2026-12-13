# Thiết kế: view Excel, view Kanban, xuất Excel

Ngày 2026-12-13. REQ-20261213-01 đến -03. Chủ dự án đã duyệt (gồm thư viện `write-excel-file`).
Cả ba chạy trên trình duyệt: không thêm API, không đổi database, không tốn thêm CPU Workers.

## REQ-01 Xuất Excel (Danh sách, Gantt)
- Nút **Xuất Excel** trên thanh công cụ. Xuất đúng các dòng đang hiện (phạm vi, khóa, bộ lọc, mức mở, sort).
- Cột: TT, Cấp, Công việc (thụt theo cấp), Assignee, Trạng thái, Urgent, Bắt đầu, Kết thúc, Số ngày, %. Ngày là ô
  kiểu ngày; chữ luôn là chuỗi (không thành công thức).
- Gantt: thêm cột thời gian theo zoom (ngày, tuần, tháng), tô màu theo trạng thái; mục thiếu một ngày: "●" tại ngày
  đó. Quá 1.000 cột thì lên đơn vị thô hơn. Đóng băng dòng tiêu đề và các cột tới Công việc.
- Thư viện `write-excel-file`, tải khi bấm nút. Lỗi thì float message.

## REQ-02 Kanban (`/projects/kanban`)
- Card: cấp ngay dưới node đang chọn (MyPM: các Space), theo bộ lọc. Không có cấp dưới: báo trống.
- Cột: To Do, In Progress, Hold, Done, Cancelled. Trong cột theo Rank. Urgent, Assignee, ngày, % hiện trên card.
- Kéo bằng chuột sang cột khác đổi trạng thái; trong cột đổi Rank. Bàn phím trên tay nắm: trái, phải đổi cột; lên,
  xuống đổi Rank. Cảm ứng không kéo.
- Giữ ST-03, ST-04: card có cấp dưới chỉ thả được To Do, Cancelled (hỏi xác nhận, có Hoàn tác); cột khác mờ đi.
- Card trượt 300ms tới chỗ mới, luôn chạy.

## REQ-03 View Excel (`/projects/excel`)
- Dòng: node đang chọn và mọi cấp dưới, theo Rank (MyPM: tất cả). Không lọc, không đóng nhánh.
- Cột chỉ đọc: TT, Cấp. Sửa: Tên, Assignee, Mô tả, Trạng thái, Urgent, Bắt đầu, Kết thúc, Số ngày, %. Ô bị khóa theo
  quyền và quy tắc (mục cha: trạng thái chỉ To Do, Cancelled; không sửa %).
- Màu nền dòng: Space, Project, Epic, Task mỗi cấp một màu; Subtask không màu.
- **Bản nháp**: sửa ô chỉ vào bản nháp; số của mục cha tính lại ngay. Ghi khi bấm **Save** hoặc 60 giây sau thay đổi
  đầu tiên chưa lưu. **Bỏ thay đổi** xóa nháp.
- Rời view (kể cả sang module khác) khi còn nháp: hộp **Lưu / Không lưu / Ở lại**. Đóng tab: cảnh báo mặc định của
  trình duyệt.
- Bàn phím: Enter, Shift+Enter xuống, lên; mũi tên lên, xuống đổi dòng; trái, phải đổi cột khi con trỏ ở mép chữ;
  Tab như thường; Alt+Enter xuống dòng trong Mô tả; Esc bỏ chữ đang gõ.
- Dán khối copy từ Excel: điền từ ô đang đứng sang phải, xuống dưới; ô không sửa được hoặc giá trị sai bị bỏ qua và
  được đếm trong thông báo.
