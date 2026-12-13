# Thiết kế: card Today và tooltip nút đổi view

Ngày: 2026-12-13. Trạng thái: đã duyệt.

## Mục đích

Tooltip không bị con trỏ che; card Today nhìn được thời hạn còn lại và đi thẳng tới vị trí mục ở Danh sách.

## Đã chốt

- Tooltip hàng nút đổi view (màn hình rộng) hiện bên trái icon.
- Card Today rộng thêm 20% (768px lên 921.6px).
- Ô trạng thái trên card cùng chiều cao và cỡ chữ với nút Check-in. Panel Chi tiết không đổi.
- Ngày bắt đầu nằm ngoài card bên trái, ngày kết thúc ngoài card bên phải (dd/MM, thiếu thì "—"). Dưới 640px hai
  ngày nằm ngay trên card.
- Cạnh ngày kết thúc: `(n)` là số ngày làm việc sau hôm nay đến hết ngày kết thúc, trừ thứ Bảy, Chủ nhật, ngày lễ.
  Quá hạn: số âm (các ngày làm việc sau ngày kết thúc đến hết hôm nay), màu đỏ. Done, Cancelled, chưa có ngày kết
  thúc: không hiện số. Không tải được ngày lễ: vẫn tính (chỉ trừ cuối tuần) và báo một câu.
- Icon "Xem trong Danh sách" cạnh tên việc chính của card: sang Danh sách toàn bộ, mở nhánh cha, cuộn tới dòng và tô
  sáng vài giây; bỏ bộ lọc và khoanh nhánh; Folder mode thì mở thư mục cha. Mục ngoài vùng khóa: ở lại Today và báo.

## Tab Urgent (bổ sung, đã duyệt)

- View Today có hai tab: Today (mặc định) và Urgent. Địa chỉ tab Urgent là `/projects/today?tab=urgent` nên Back từ
  Danh sách hay đóng Chi tiết vẫn ở đúng tab.
- Urgent: mọi mục xem được đang bật cờ, chưa Done, Cancelled; không theo phạm vi, vùng khóa; hạn gần trước, chưa có
  ngày xuống cuối; không kéo đổi thứ tự. Mục cha chỉ có con Urgent thì không liệt kê.
- Card dùng chung; chỗ nút `×` thay bằng nút **Today** bật tắt.

## Cách làm

Chỉ sửa giao diện. Ngày lễ đọc từ `GET /api/holidays` sẵn có (người đăng nhập nào cũng đọc được). Không đổi API,
database, thư viện.

## Đã cân nhắc

- Tooltip bên dưới nhưng cách xa con trỏ: vẫn dễ bị che khi phóng to con trỏ. Chọn bên trái theo đề nghị.
- Tính số ngày ở API: thêm việc cho Worker mà không cần. Chọn tính ở trình duyệt.
