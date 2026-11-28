# Thiết kế: thêm và xóa object

Ngày 2026-11-28. Trạng thái: **đã duyệt**. Yêu cầu: REQ-20261128-33 (thêm), REQ-20261128-34
(xóa). Chữ **(AI chọn)** đánh dấu điểm AI tự quyết.

## 1. Mục đích

Tạo cấp dưới ngay tại chỗ đang xem, và xóa object kèm toàn bộ cấp dưới, mà ID và key đã cấp không bị dùng lại.

## 2. Phương án xóa

| Cách | Đánh đổi |
|---|---|
| A. Đánh dấu đã xóa | Khôi phục được lâu dài; dữ liệu thừa nằm lại |
| B. Xóa hẳn ngay, hoàn tác bằng cách tạo lại | Phải tạo lại đúng ID, dễ sai |
| **C. Hoãn 10 giây rồi xóa hẳn (chủ dự án chọn)** | Cần bảng nhớ key đã xóa; phải xử lý đóng trang giữa chừng |

Project key: **người dùng tự nhập, hệ thống nhớ key đã xóa** (chủ dự án chọn).

## 3. Không dùng lại ID và key

| Giá trị | Cách bảo đảm |
|---|---|
| ID | Bộ đếm của database chỉ tăng, ID mới = lớn nhất đã cấp + 1 (đang có) |
| Số của Epic, Task, Subtask | `last_child_no` ở mục cha giữ số lớn nhất đã cấp; ghi lại trước khi xóa con |
| Space key, Project key | Bảng mới `retired_codes`; key của mọi Space, Project bị xóa được ghi vào đó, không nhập lại được |

## 4. Nút thêm (+)

| View | Vị trí |
|---|---|
| Danh sách | Cuối ô **Công việc**, căn phải |
| Gantt | Cuối ô tên của dòng, căn phải |
| Mindmap | Góc trên bên phải của nút object (cạnh phải đang có nút đóng mở) **(AI chọn)** |
| Lịch tháng | Không có |

- Hiện khi trỏ chuột vào object hoặc khi focus bằng bàn phím; trên cảm ứng luôn hiện.
- Subtask không có nút. Nhãn: `Thêm <cấp dưới> vào <tên>`.
- Bấm không mở, đóng nhánh và không mở bảng chi tiết.

## 5. Bảng thêm mới (bên phải)

| Trường | Ghi chú |
|---|---|
| Project key | Chỉ khi thêm Project: A–Z viết hoa, 1–8 ký tự, bắt buộc, không trùng key đang có hoặc đã xóa |
| Tên | Bắt buộc, tối đa 200 ký tự |
| Mô tả | Tùy chọn |
| Bắt đầu, Kết thúc, Số ngày | Điền sẵn bằng ngày của mục cha, nên cha không đổi ngày |
| Trạng thái, Urgent | Điền sẵn To Do, tắt; chọn được cả 5 trạng thái |

- Bấm **Save** mới tạo. Đóng khi đã nhập mà chưa lưu: hỏi Lưu, Bỏ, Ở lại.
- Save xong: đóng bảng, mở nhánh cha ở view đang xem; mục mới nằm cuối các mục cùng cấp **(AI chọn)**. Đang
  lọc mà mục mới không khớp thì không hiện.
- Ngày và trạng thái mục cha tính lại theo quy tắc đang có. Ví dụ cha đang Done thêm con To Do sẽ thành
  In Progress. Chọn ngày ngoài khoảng của cha thì cha rộng ra; các mục anh em không co giãn.
- Lỗi (mất kết nối, key đã dùng): giữ nguyên bảng và chữ đã nhập, báo lý do. Không tạo gì trên màn hình trước
  khi database nhận **(AI chọn)**.
- Địa chỉ `?new=<mã mục cha>`, để nút Back đóng bảng **(AI chọn)**.
- Chưa có nút thêm **Space**.

## 6. Xóa

Nút **Xóa** (đỏ) ở cuối bảng chi tiết. Xóa một mục là xóa toàn bộ cấp dưới.

| Cấp | Cách xóa |
|---|---|
| Subtask | Xóa ngay trên màn hình, có **Hoàn tác** 10 giây, hết hạn mới xóa trong database. Không hỏi trước |
| Task, Epic, Project, Space | Hộp xác nhận nêu tên và số mục cấp dưới bị xóa theo; đồng ý thì xóa hẳn ngay, **không hoàn tác** |

- Trong 10 giây chờ, Subtask được xóa thật khi: hết giờ, đóng thông báo, làm một thay đổi khác, rời module,
  ẩn hoặc đóng trang **(AI chọn)**. Tải lại dữ liệu không làm nó hiện lại.
- Mất kết nối đúng lúc xóa: báo `Chưa lưu được` và mục hiện lại.
- Xóa xong thì đóng bảng; đang xem phạm vi bị xóa thì chuyển lên cấp trên.
- Mục cha mất con cuối cùng giữ ngày và trạng thái đã tính (quy tắc BR-08).
- **Không xóa được Space cuối cùng**, vì chưa có cách tạo Space mới **(AI chọn)**.
- Hai tab: xóa mục đã bị xóa coi như thành công; sửa mục đã bị xóa thì báo lỗi và tải lại.

## 7. Database, API

- Migration mới: bảng `retired_codes (code text primary key)`, kèm file hoàn lại. `npm run db:seed -- --reset`
  xóa cả bảng này. Bạn cần chạy `npm run db:migrate` một lần.
- `POST /api/items`: tạo một mục. API tự cấp ID và số, kiểm tra cấp cha và key; mã chuỗi trên URL do giao diện
  sinh ngẫu nhiên và API kiểm tra trùng **(AI chọn)**.
- `POST /api/changes`: thêm loại thay đổi `delete`; xóa cả nhánh, ghi key đã bỏ và `last_child_no` trong một
  transaction.
- Cùng các chốt an toàn đang có: chỉ trang của ứng dụng gọi được, giới hạn kích thước, kiểm đầu vào.
- Cloudflare gói Free: mỗi lần tạo hoặc xóa chỉ vài truy vấn. Khi chưa có đăng nhập, ai gọi được API đều xóa
  được, nên **không đưa bản này lên mạng công khai** trước khi có đăng nhập.

## 8. Kiểm thử

Vitest (quy tắc, hàng đợi, API và database `mypm_test`: key đã bỏ, số không cấp lại, xóa cả nhánh),
React Testing Library (nút +, bảng thêm mới, xóa, hoàn tác), trình duyệt trên database local.

## 9. Ngoài phạm vi

Tạo Space; sửa key; khôi phục mục đã xóa; sắp xếp lại thứ tự; xóa nhiều mục cùng lúc.
