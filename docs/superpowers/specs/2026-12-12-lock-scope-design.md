# Khóa phạm vi trên cây thư mục — thiết kế

Ngày 2026-12-12. Trạng thái: **đã duyệt** (2026-12-12). REQ-20261212-02.

## 1. Mục đích

Tập trung vào một nhánh: các màn hình chỉ hiện từ node đã khóa trở xuống.

## 2. Phương án

Lưu một giá trị "node đang lock" trong store giao diện và lọc ở nguồn cây, mọi màn hình dùng chung một quy tắc.
Không đưa lên URL vì sẽ mất khi đổi module. Không đổi API, database; khóa chỉ lọc hiển thị, **không phải phân quyền**.

## 3. Cây bên trái

- Nút icon `Lock` ở node Space, Project, Epic, chỉ hiện khi trỏ vào node (hoặc focus bàn phím). Cảm ứng: luôn hiện
  ở node đang chọn. Node đang lock dùng icon `LockOpen` để mở khóa.
- Lock: chọn node đó; cây chỉ còn node và cấp dưới (ẩn dòng MyPM, cấp trên, nút thêm Space); node lock mở sẵn;
  float message `Đã lock tại node {tên}` 5 giây.
- Lock node con thì khóa chuyển xuống node con. Mở khóa hiện lại cây đầy đủ, giữ node đang chọn.

## 4. Phạm vi áp dụng

- Danh sách, Gantt, Mindmap, Báo cáo check-in. Đường dẫn đầu trang bắt đầu từ node lock.
- Phạm vi hoặc mục trên URL nằm ngoài vùng khóa thì đưa về node lock.
- Lịch: như cũ, cây đầy đủ. Cài đặt: không áp dụng. Badge vẫn hiện ở mọi màn.

## 5. Thanh trạng thái

Badge nền cam `Đang lock tại node {tên}. Thoát`; **Thoát** mở khóa. `VersionFooter` thêm chỗ `badge`.

## 6. Ghi nhớ

Lưu trên trình duyệt (`mypm-projects-ui`, khóa `lock`), tải lại vẫn còn; giá trị đọc lên được kiểm định dạng.
Node không còn (bị xóa, bị thu quyền) thì tự mở khóa.
