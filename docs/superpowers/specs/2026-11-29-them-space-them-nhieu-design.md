# Thiết kế: thêm Space từ thanh bên và thêm nhiều mục một lần

Ngày 2026-11-29. Trạng thái: **đã duyệt**. Yêu cầu: REQ-20261129-07 (MyPM, thêm Space),
-08 (thêm nhiều), -09 (thanh trạng thái), -10 (Save đóng bảng và báo kết quả). Chữ **(AI chọn)** đánh dấu điểm AI tự quyết.

## 1. Mục đích

Tạo được Space mới trên giao diện, và nhập nhanh nhiều mục (kèm cấp dưới) bằng chữ.

## 2. Thanh bên

- Mục `Tất cả` đổi tên thành **MyPM**. Đường dẫn ở đầu trang và nút gốc của Mindmap (`Tất cả dự án`) đổi theo
  **(AI chọn)**.
- Cuối dòng MyPM có nút **+** (nhãn `Thêm Space`), hiện khi trỏ hoặc focus, cảm ứng luôn hiện. Chỉ dòng này có
  nút + trong thanh bên; nút + ở các view giữ nguyên.

## 3. Thêm Space

- Mở bảng thêm mới hiện có, địa chỉ `?new=root` **(AI chọn)**.
- Trường: **Space key** (bắt buộc, A–Z, 1–8 chữ, chưa từng dùng), tên, trạng thái, Urgent, ngày, mô tả. Ngày
  điền sẵn hôm nay **(AI chọn)**.
- Space mới đứng cuối danh sách. Lưu xong chuyển phạm vi sang Space đó **(AI chọn)**.
- API `POST /api/items` nhận `parentId: null` để tạo Space.
- Vẫn không xóa được Space cuối cùng.

## 4. Thêm một / thêm nhiều

Đầu bảng thêm mới có công tắc **Thêm 1** (mặc định, màn hình hiện tại) và **Thêm nhiều**. Công tắc chỉ có khi
cấp đang thêm là **Epic, Task hoặc Subtask**; Space và Project chỉ thêm từng mục (chủ dự án chọn). Dùng
`SegmentedControl` (đã được đồng ý trong UI-DESIGN, nay dựng). Ô bắt buộc có dấu `*`.

Thêm nhiều là một ô chữ lớn, nhãn `Danh sách *`, kèm ví dụ cách viết. Nút **Save** bật khi có ít nhất một dòng.

## 5. Cách viết

Mỗi dòng một mục: `tiêu đề, ngày bắt đầu, ngày kết thúc, số ngày`. Chỉ tiêu đề bắt buộc. Dòng trống bỏ qua.

### 5.1. Cấp (chủ dự án chọn: đếm số dấu)

- Không có `-`: mục ở cấp đang thêm. `-`: thấp hơn một cấp. `--`: thấp hơn hai cấp.
- Cha của một dòng là dòng **gần nhất phía trên** có ít hơn đúng một dấu. Các dòng cùng số dấu dưới cùng một cha
  là anh em. Gặp dòng ít dấu hơn thì các dòng sau tính theo dòng đó.
- Dòng chỉ được sâu hơn dòng liền trên **tối đa một cấp**. Nhảy cấp (ví dụ `--` ngay sau dòng không dấu, hoặc
  dòng đầu tiên có dấu) là lỗi.
- Tối đa 3 cấp tính từ cấp đang thêm, không quá Subtask:

| Đang thêm | Không dấu | `-` | `--` |
|---|---|---|---|
| Epic | Epic | Task | Subtask |
| Task | Task | Subtask | Lỗi |
| Subtask | Subtask | Lỗi | Lỗi |

Ví dụ khi đang thêm Epic:

```text
Epic A
-Việc 1        Task, con của Epic A
--Việc 2       Subtask, con của Việc 1
-Việc 3        Task, con của Epic A
Epic B
--Việc 4       Lỗi: Epic B chưa có cấp ngay dưới
-Việc 5        Task, con của Epic B
--Việc 6       Subtask, con của Việc 5
```

- Từ ba dấu trở lên là lỗi. Khoảng trắng giữa các dấu và tiêu đề được bỏ qua **(AI chọn)**. Dòng **sai cấp** không
  làm cha của dòng nào; dòng chỉ sai ngày hoặc tiêu đề vẫn làm cha, để lỗi không lan sang cấp dưới **(AI chọn)**.

### 5.2. Tách trường

- Dòng có ký tự Tab giữa các phần (dán từ bảng tính) là lỗi **(bổ sung sau review)**.
- Ngăn bằng dấu phẩy. Chỉ các phần **cuối dòng** có dạng ngày hoặc số nguyên mới là trường; phần còn lại là tiêu
  đề, nên tiêu đề được chứa dấu phẩy và số.
- Thứ tự: ngày bắt đầu, ngày kết thúc, số ngày. Phần để trống giữ chỗ, ví dụ `Họp, , 15/10` chỉ có ngày kết
  thúc **(AI chọn)**.

| Có trên dòng | Hiểu là |
|---|---|
| Không gì | Ngày của mục cha |
| Một ngày | Ngày bắt đầu; kết thúc theo mục cha, sớm hơn bắt đầu thì bằng bắt đầu |
| Hai ngày | Bắt đầu, kết thúc |
| Một ngày, một số | Bắt đầu và số ngày |
| Hai ngày, một số | Cả ba phải khớp, không khớp là lỗi **(AI chọn)** |
| Một số | Số ngày, bắt đầu theo mục cha |
| Số đứng trước ngày | Lỗi |

"Mục cha" của dòng có dấu là dòng cha của nó (mục 5.1), theo ngày đã hiểu ra của dòng đó.

### 5.3. Ngày và số

- Ngày: `ngày/tháng`, `ngày/tháng/yy`, `ngày/tháng/yyyy`; dấu ngăn `/`, `-` hoặc `.` **(AI chọn)**. Không ghi năm
  là năm nay; `yy` là `20yy`. Ngày không tồn tại (31/02) là lỗi.
- Số ngày: số nguyên 1–3650. Cuối = bắt đầu + số ngày − 1.
- Kết thúc trước bắt đầu là lỗi. Tiêu đề tối đa 200 ký tự.
- Tiêu đề kết thúc bằng `, số` (ví dụ `Giai đoạn, 2`) sẽ hiểu là số ngày; bảng phân tích cho thấy để sửa.

## 6. Bảng phân tích

Bấm **Save** mở hộp thoại, chưa ghi gì:

- Bảng: số dòng, cấp (thụt theo cây), tiêu đề, bắt đầu, kết thúc, số ngày.
- Dòng lỗi tô đỏ kèm lý do và cách sửa. Còn lỗi thì nút **Tạo** bị khóa; **Sửa lại** quay về ô chữ, giữ nguyên.
- Mục có cấp dưới lấy ngày theo cấp dưới (quy tắc đang có), bảng hiện ngày sau khi tính và ghi chú **(AI chọn)**.
- Không lỗi thì **Tạo N mục**.

Mục tạo ra: trạng thái To Do, không Urgent, mô tả trống. Tối đa **50 dòng** một lần **(AI chọn)**.

## 7. Lưu

| Cách | Đánh đổi | Chọn |
|---|---|---|
| API mới `POST /api/items/batch`, một transaction, chèn bằng một câu lệnh | Thêm một route; tất cả hoặc không gì | **Chọn** (AI) |
| Gọi `POST /api/items` lần lượt | Không đổi API; lỗi giữa chừng để lại dở dang, nhiều request | Không |

API kiểm lại mọi quy tắc (cấp, ngày, tiêu đề, số lượng), tự cấp ID và số. Lỗi thì không tạo gì, giữ chữ đã nhập.
Giao diện chỉ thêm mục sau khi database đã nhận. Gói Free: số truy vấn không tăng theo số dòng để giữ CPU thấp.

## 8. Mã

Quy tắc đọc chữ nằm ở `domain/` (hàm thuần, không phụ thuộc giao diện). Không thêm thư viện, không đổi schema,
không cần migration.

## 8a. Thanh trạng thái (REQ-20261129-09)

- Bên **trái**: `DB: … · MyPM · Build …`. Trang đăng nhập chỉ có `MyPM · Build …`.
- Bên **phải**: trạng thái lưu; chữ `Đã lưu` đổi thành `Saved`. Các trạng thái khác (đang chờ, đang lưu, chờ đăng
  nhập, chưa lưu được) giữ nguyên chữ **(AI chọn)** và nằm cùng chỗ.
- Thông báo kết quả (mục 8b) đứng ngay bên trái trạng thái lưu.
- Màn hình hẹp: chữ dài bị cắt bằng dấu ba chấm, không xuống dòng **(AI chọn)**.

## 8b. Bấm Save thì đóng bảng và báo kết quả (REQ-20261129-10)

| Bảng | Khi database đã nhận |
|---|---|
| Chi tiết: Save, Thử lại, hoặc Lưu trong hộp hỏi | Đóng bảng, báo `Đã cập nhật “tên”`. Lưu trong hộp hỏi khi đang chuyển sang mục khác thì chuyển tiếp **(AI chọn)** |
| Thêm 1 | Đóng bảng, báo `Đã thêm <cấp> “tên”` |
| Thêm nhiều: Tạo trong hộp phân tích | Đóng hộp và bảng, báo `Đã thêm N mục` |

- Trong lúc chờ, nút ở trạng thái đang xử lý. **Lỗi thì bảng ở lại**, giữ chữ đã nhập và báo lỗi như hiện nay
  **(AI chọn)**.
- Thông báo nhấp nháy 2 lần, giữ thêm khoảng 2 giây rồi tự ẩn **(AI chọn)**. Máy đặt giảm chuyển động thì không
  nhấp nháy. Trình đọc màn hình đọc một lần. Thông báo mới thay thông báo cũ.
- Các thay đổi tự lưu (trạng thái, ngày, kéo thả) không có thông báo này.

## 9. Kiểm thử

Unit test cho từng dòng của bảng mục 5; React Testing Library cho công tắc, hộp phân tích, nút + ở thanh bên;
test database cho tạo Space, tạo cả cụm và hủy khi một mục sai; trình duyệt ở 375px và 1366px.

## 10. Ngoài phạm vi

Việc thêm, xóa dữ liệu thật do chủ dự án làm trên giao diện sau khi tính năng xong; không đưa dữ liệu đó vào mã
hay tài liệu của repo công khai.

Thêm nhiều cho Space, Project; nhập trạng thái, mô tả trong dòng; nhập từ file; sắp xếp lại thứ tự.
