# Thiết kế: chỉnh Danh sách, Lịch tháng, Gantt và Mindmap

Ngày 2026-12-01. Trạng thái: **đã duyệt** (2026-12-01). Yêu cầu: REQ-20261201-03. Chữ **(AI chọn)** đánh dấu điểm AI tự quyết,
cần xem khi duyệt.

## 1. Mục đích

Đọc Danh sách và Gantt dễ hơn (ngày đủ năm, chữ đậm đúng chỗ, tiến độ nhìn thấy trên thanh), thống nhất hàng chú
giải, dành Lịch tháng cho công việc lặp lại sau này, và dựng nhánh ngay trên Mindmap.

**Không làm:** công việc lặp lại; đổi quy tắc ngày, trạng thái, %; đổi database hoặc API; thêm thư viện; xuất ảnh
Mindmap; phím tắt Mindmap; thêm mục ngang cấp hoặc xóa trên node.

## 2. Phương án đã cân nhắc

| Việc | Phương án | Đánh đổi | Chọn |
|---|---|---|---|
| Kéo mép cột Gantt | **Tách `SidebarHandle` thành `ResizeHandle` dùng chung** | Phải sửa thanh bên đang chạy | AI chọn |
| | Viết riêng cho Gantt | Không đụng thanh bên, hai bản gần giống nhau | |
| Viền thanh Gantt | **Bỏ viền trạng thái, giữ viền hồng Urgent** | Còn một loại viền | Chủ dự án |
| | Bỏ mọi viền | Urgent chỉ còn icon | |
| Tạo node Mindmap | **Gửi database rồi mới hiện node** | Chờ một nhịp, không có node "ma" | AI chọn |
| | Hiện ngay, lưu sau | Nhanh hơn, phải xử lý lưu lỗi | |
| `+` trên node Space | **Vẫn mở bảng thêm để nhập key** | Khác các cấp còn lại | Chủ dự án |
| | Tự sinh key | Key cố định mà không do người dùng đặt | |
| Toàn màn hình | **Khung phủ kín cửa sổ ứng dụng** | Thanh trình duyệt vẫn còn | AI chọn |
| | Fullscreen của trình duyệt | Che mất bảng chi tiết, thông báo, tooltip | |

## 3. Hàng chú giải trạng thái

Bốn view dùng đúng một hàng chú giải như Gantt (badge có icon và tên, kèm nút Bỏ lọc). Danh sách bỏ kiểu chữ chỉ
thị; bỏ tham số `letters` của `StatusLegend`. Cột **Chuyển** vẫn dùng chữ T, P, D, C, H, tên đầy đủ xem ở tooltip.

## 4. Danh sách

- **Bắt đầu, Kết thúc:** nới cột từ khoảng 124px để thấy đủ `dd/MM/yyyy` kèm nút lịch; đo trên trình duyệt. Vẫn
  không cuộn ngang ở 1280px và 1366px với thanh bên rộng nhất; cần thì thu cột khác và nâng ngưỡng cuộn ngang
  **(AI chọn)**. Điện thoại cũng phải thấy đủ năm.
- **Chữ đậm ở cột Trạng thái:** chỉ mục **không có con** (cuối nhánh) và đang In Progress, Hold hoặc hiện cờ
  Urgent. Mục có con không bao giờ đậm, kể cả khi đang đóng hoặc bị lọc mất con.

## 5. Lịch tháng

- Giữ khung lịch, nút chuyển tháng, Hôm nay; **không hiện công việc nào**, vì thế bỏ luôn kéo thả trên lịch.
- Bỏ ô **Hiển thị cấp** và thông báo "không mục nào khớp bộ lọc" **(AI chọn)**. Hàng chú giải vẫn có (mục 3), bộ
  lọc đặt ở đây vẫn tác dụng sang view khác.
- Thư viện FullCalendar giữ lại cho chức năng sau.

## 6. Gantt

### 6.1. Kéo mép cột công việc

- Từ 768px: kéo đường chia giữa cột Tên và sơ đồ. Rộng 160–560px, mặc định 320px (như hiện nay) **(AI chọn)**.
- Bàn phím: mũi tên đổi 16px, Home/End về hẹp nhất, rộng nhất; bấm đúp về mặc định. Trình duyệt nhớ độ rộng, giá
  trị đọc lên được kiểm tra.
- Dưới 768px giữ cột 160px, không kéo.
- Component mới `ResizeHandle` (`src/shared/ui/`): `label`, `value`, `min`, `max`, `step`, `resetValue`,
  `onChange`. Thanh bên chuyển sang dùng nó, hành vi không đổi.

### 6.2. Thanh công việc

- Mọi thanh (mục cha lẫn cuối nhánh) tô từ mép trái một dải màu **đậm hơn nền thanh**, rộng bằng % hoàn thành, cao
  bằng cả thanh. Thay dải mỏng ở đáy mục cha. Không tính được % thì không tô.
- Màu dải pha từ màu viền và màu nền của trạng thái **(AI chọn)**; icon trên thanh dùng màu chữ của trạng thái để
  vẫn đọc được. Kiểm cả sáng và tối.
- Bỏ viền thanh, kể cả viền đứt của Cancelled (vẫn mờ 55%). Mục cấp cha không khớp bộ lọc: mờ đi thay cho viền đứt
  **(AI chọn)**. **Urgent giữ viền hồng.**
- Chú thích khi trỏ và nhãn cho trình đọc màn hình thêm % hoàn thành **(AI chọn)**.
- Kéo dời, kéo mép đổi độ dài giữ nguyên.

## 7. Mindmap

### 7.1. Thêm node bằng dấu +

- Node Project, Epic, Task: bấm **+** tạo ngay một Epic, Task, Subtask tên `Epic mới`, `Task mới`, `Subtask mới`,
  ngày bằng ngày của cha, To Do. Nhánh cha tự mở. Node mới được đánh dấu đang chọn.
- Node Space: vẫn mở bảng thêm Project.
- Trong lúc chờ database, nút + của node đó khóa. Lỗi thì báo ở thanh trạng thái, không có node nào được thêm.
- Đang lọc làm node mới bị ẩn: báo ở thanh trạng thái **(AI chọn)**.
- Quy tắc tính của cha giữ nguyên (thêm con To Do có thể đổi trạng thái, % của cha).
- Danh sách và Gantt: nút + vẫn mở bảng thêm như cũ.

### 7.2. Sửa tên ngay trên node

- Bấm vào **chữ tên**: ô nhập thay chỗ tên, chọn sẵn cả chữ. Enter hoặc rời ô thì lưu, Esc bỏ. Tên trống không lưu,
  giữ tên cũ.
- Bấm chỗ khác trên node: mở bảng chi tiết như hiện nay. Vùng bấm của tên chỉ rộng bằng chữ.
- Bàn phím: tên là nút, Enter mở ô nhập.

### 7.3. Tìm node và căn node

- Ô **Tìm node** trên hàng công cụ: gõ tên, không phân biệt hoa thường và dấu; hiện tối đa 10 mục trong phạm vi và
  bộ lọc đang xem **(AI chọn)**, kèm cấp và tên cha. Chọn (chuột hoặc mũi tên + Enter) thì mở các cấp trên, đưa node
  vào giữa, đánh dấu đang chọn; không mở bảng chi tiết.
- Node **đang chọn** là node vừa bấm, vừa tạo hoặc vừa tìm, có viền màu nhấn.
- Nút **Căn node**: đưa node đang chọn vào giữa; chưa chọn thì khóa.

### 7.4. Toàn màn hình

Nút phóng Mindmap (kèm hàng công cụ) phủ kín cửa sổ; bấm lại hoặc Esc để thoát. Esc ưu tiên đóng ô nhập, bảng
đang mở trước. Rời view thì thoát.

## 8. Dữ liệu, an toàn, Cloudflare

Không đổi database, API, quy tắc ghi; không cần migrate. Mỗi lần bấm + trên Mindmap gửi đúng một yêu cầu tạo đã có;
sửa tên gửi một thay đổi qua hàng đợi hiện có. Không thêm truy vấn hay kết nối. Tên nhập trên node hiển thị dạng
chữ, kiểm tra như ở bảng chi tiết.

## 9. Tài liệu cập nhật

BRD (3.3, 3.4, LOC-01, LOC-03, THEM-01, THEM-02), UI-DESIGN (5.0, 5.2, 5.3, 8), README, TRACEABILITY, CHANGE_LOGS,
`version.json`.

## 10. Kiểm thử và phát hành

- Viết test trước: chữ đậm; một hàng chú giải ở bốn view; lịch trống; `ResizeHandle`; dải % và viền Gantt; tạo, sửa
  tên, tìm, căn, toàn màn hình trên Mindmap.
- Trình duyệt, database test local: 375, 768, 1280, 1366px, sáng và tối; kéo chuột thật; đo ô ngày.
- Làm thẳng trên `main`, kiểm chứng đạt thì AI commit **(AI chọn**, như REQ-20261201-02**)**; chủ dự án push.

## 11. Điều chỉnh khi làm (đo trên trình duyệt)

- Cột Bắt đầu, Kết thúc rộng 152px, lề trong ô ngày thu còn 4px: ô cần khoảng 131px, rộng 144px. Ngưỡng cuộn
  ngang giữ 940px (cảm ứng 1080px), nên cột Công việc hẹp hơn trước: 259px ở 1366px, 173px ở 1280px.
- Thanh Gantt bỏ viền thì mục Cancelled chỉ còn mờ và gạch tên.
- Khi toàn màn hình, thông báo kết quả hiện trên hàng công cụ Mindmap vì thanh trạng thái bị che.

## 12. Để người làm tự quyết

Tên hàm, cách chia file, độ rộng cột và giá trị CSS theo token trong UI-DESIGN.
