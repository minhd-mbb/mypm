# Thiết kế: Recurring, Calendar theo ngày kết thúc, Today

Ngày 2026-12-13.

## Mục đích

- Tách việc định kỳ khỏi hạn chót của công việc.
- Gom các việc cần tập trung hôm nay vào một chỗ.

Không làm: kéo badge để đổi ngày trên Calendar; tự xóa dấu Today qua ngày; hiện việc định kỳ ở view khác.

## 1. Recurring

View Lịch hiện tại đổi tên thành **Recurring** (`view=recurring`). Chức năng, dữ liệu và cách chọn phạm vi giữ nguyên
(không theo lock). Liên kết cũ `view=calendar` sẽ mở Calendar mới.

## 2. Calendar (`view=calendar`)

- Hiện ngày kết thúc của node đang chọn và mọi cấp dưới. Mục không có ngày kết thúc thì không hiện.
- Cây bên trái mở tới Task; theo lock như các view khác.
- Có hàng chú giải lọc trạng thái, Urgent như các view khác.
- **Tháng:** mỗi mục một badge (cấp và tên rút gọn) ở ô ngày kết thúc; quá 4 thì "+n". Rê chuột thấy tên đầy đủ.
- **Tuần:** khung T-4 … T+10. Bên trái là danh sách mục có ngày kết thúc trong khung, hình tròn (mầu theo trạng thái)
  ở cột ngày kết thúc.
- Bấm badge, hình tròn hoặc tên thì mở panel Chi tiết. Chỉ xem, không thêm mục từ đây.

## 3. Today

### Dấu Today

- **Riêng từng người.** Người chỉ có quyền xem cũng đánh dấu được mục mình thấy.
- Đánh dấu đúng mục được chọn, mọi cấp (như nút Urgent), không lan xuống cấp dưới.
- Giữ tới khi bỏ. Mục Done, Cancelled vẫn nằm trong Today, làm mờ.
- Lưu ngay, không chờ tự lưu, không nằm trong Hoàn tác. Lỗi thì trả dấu về như cũ và báo.

### Nút ở panel Chi tiết

Nút **Today** bật tắt, đặt cạnh Urgent.

### View Today (`view=today`)

- Mọi mục đã đánh dấu, không phụ thuộc node đang chọn hay lock.
- Mỗi dòng: cấp, tên, đường dẫn cha, trạng thái (đổi được theo quyền), ngày kết thúc, nút bỏ Today.
- Thứ tự: chưa xong trước, rồi theo ngày kết thúc (trống ở cuối), rồi theo tên.

### Cột Today ở Kanban

- Cột thứ sáu ở ngoài cùng bên phải, ngăn với các cột trạng thái bằng một đường kẻ dọc suốt bảng.
- Hiện ở mọi phạm vi, kể cả node không có cấp dưới, và gồm mọi mục đã đánh dấu.
- Kéo card từ cột trạng thái vào thì đánh dấu; card vẫn ở cột trạng thái. Trạng thái không đổi.
- Card trong cột Today có nút bỏ (×) và mở được Chi tiết; không kéo ra.
- Dùng bàn phím hoặc cảm ứng: đánh dấu qua nút ở panel Chi tiết.

## Dữ liệu và API

- Bảng `today_marks (user_id, item_id, marked_at)`, khóa chính (user_id, item_id), xóa theo user và mục; thu quyền
  role Data API. Migration 0015, cần `npm run db:migrate` trước khi push.
- `GET /api/today`, `PUT /api/today/:id`, `DELETE /api/today/:id`. Server chỉ nhận và trả mục người đó được xem. Tối đa
  200 dấu mỗi người.
- Cloudflare Free: một truy vấn nhỏ khi mở ứng dụng, một khi bật tắt dấu; không thêm dịch vụ hay thư viện.

## Cách đã cân nhắc

- **Bảng dấu riêng từng người** (chọn): đúng nghĩa "việc tôi tập trung"; thêm một bảng và API.
- **Cờ chung trên mục như Urgent:** ít mã hơn nhưng dấu của người này đè người khác, người chỉ xem không dùng được.
- Lưu trong trình duyệt: không cần database nhưng mất khi đổi máy.

## Thứ tự làm

1. Đổi tên Recurring và thêm Calendar (không đụng database).
2. Today: database, API, nút, view, cột Kanban.
