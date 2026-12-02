# Thiết kế ngắn (đợt B): thứ tự mặc định theo ngày bắt đầu, kéo thả đổi thứ tự

Ngày 2026-12-02. Trạng thái: **đã duyệt** (chủ dự án duyệt ngày 2026-12-02, kèm nút Đặt lại thứ tự). Chữ **(AI chọn)** đánh dấu điểm AI tự quyết hoặc đề xuất mà chủ dự
án chưa sửa; xem lại khi duyệt.

## Mục đích

Danh sách, Gantt, Mindmap xếp mục theo thời gian cho dễ đọc, và cho phép tự xếp lại thứ tự theo ý mình. Thứ tự tự
xếp chỉ nằm trên trình duyệt của người dùng.

## Chủ dự án đã chọn

- **Một thứ tự dùng chung** cho Danh sách, Gantt, Mindmap, thanh bên và mục "Mục con" ở bảng chi tiết.
- Thứ tự lưu ở local storage của trình duyệt, nạp lại mỗi lần vào.

## Phương án

| Điểm | Phương án | Đánh đổi | Chọn |
|---|---|---|---|
| Cách lưu | **Danh sách mã con theo từng cha, chỉ cho cha đã được kéo** | Cha chưa kéo vẫn tự theo ngày | AI |
| | Số thứ hạng cho từng mục | Mọi mục đều bị ghim, mục mới khó đặt chỗ | |
| | Lưu vào database | Chủ dự án đã nói local storage | |
| Cách kéo | **Tay nắm riêng ở đầu dòng, dùng sự kiện pointer, thêm phím mũi tên** | Tự viết, không thêm thư viện | AI |
| | Kéo gốc của trình duyệt (HTML5) | Không có phím, khó hiện vạch thả | |
| | Thư viện kéo thả | Thêm thư viện, quá nặng cho việc này | |

## Yêu cầu

### 1. Thứ tự mặc định

- Mọi cấp (Space, Project, Epic, Task, Subtask) xếp các mục cùng cha theo **ngày bắt đầu tăng dần**; mục cha dùng
  ngày bắt đầu đã tính từ cấp con. Hòa thì giữ thứ tự tạo.
- Đổi ngày thì dòng xếp lại ngay khi ngày được lưu vào dữ liệu. Riêng lúc đang kéo thanh Gantt thì thứ tự đứng yên,
  thả xong mới xếp lại **(AI chọn)**.
- Cột TT đánh số theo thứ tự đang hiện; key không đổi.

### 2. Thứ tự tự xếp

- Chỉ đổi thứ tự giữa các mục **cùng một cha**; mục đi cùng toàn bộ cấp dưới. Đổi cha vẫn chỉ ở Mindmap như cũ.
- Cha đã được xếp tay thì giữ thứ tự đó, không theo ngày nữa: mục mới tạo, mục mới chuyển vào và mục chưa có trong
  danh sách đã lưu xếp theo ngày vào **cuối** **(AI chọn)**. Mã không còn là con của cha thì bỏ qua.
- Đang lọc, chỉ thấy một phần các mục cùng cha: thả vào chỗ nào trong phần đang thấy thì mục đứng trước mục đang
  thấy ngay sau chỗ đó, hoặc sau mục đang thấy cuối cùng **(AI chọn)**.
- Nút **Đặt lại thứ tự** (chủ dự án yêu cầu 2026-12-02) xóa thứ tự tự xếp, các mục về lại theo ngày bắt đầu.

### 3. Kéo

- **Danh sách, Gantt:** tay nắm `GripVertical` ở đầu dòng, hiện khi trỏ chuột hoặc focus. Kéo lên xuống: có vạch thả
  giữa các nhóm cùng cha, Esc hủy, thả chỗ không hợp lệ thì trả về chỗ cũ. Gantt đặt tay nắm ở cột Tên; kéo thanh
  theo chiều ngang vẫn là đổi ngày.
- **Mindmap:** thả node lên node cha hợp lệ vẫn là chuyển cha. Thả không trúng cha nào, node còn nằm trong cột của
  mình thì đổi thứ tự theo vị trí dọc so với các node cùng cha; thả lệch ra ngoài cột thì trả về chỗ cũ
  **(AI chọn)**. Câu gợi ý trên Mindmap nói thêm cách đổi thứ tự.
- **Bàn phím:** tay nắm focus được; mũi tên lên, xuống dời một chỗ trong các mục cùng cha, đọc cho trình đọc màn hình
  (`UI-DESIGN.md` mục 8: kéo được thì bàn phím cũng làm được).
- **Nút Đặt lại thứ tự:** đứng cạnh "Mở đến" ở thanh công cụ của Danh sách, Gantt, Mindmap (`Button` outline cỡ
  nhỏ, icon `ListRestart`). Tác dụng lên **phạm vi đang xem** (mục đang chọn ở thanh bên và mọi cấp dưới; chọn MyPM
  là toàn bộ) **(AI chọn)**. Vô hiệu khi trong phạm vi chưa có thứ tự tự xếp nào. Bấm thì hộp xác nhận nêu số mục cha
  sẽ được đặt lại (xóa thứ tự không hoàn tác được) **(AI chọn)**; đồng ý thì cả ba view, thanh bên và "Mục con" đều
  về theo ngày. Không đụng thứ tự của phạm vi khác.
- Cảm ứng: tay nắm không hiện; cuộn trang không bị cản. Giao diện điện thoại để giai đoạn sau.

### 4. Lưu trình duyệt

- Thêm trường `order` vào store `mypm-projects-ui`: khóa là mã cha (chuỗi rỗng cho Space), giá trị là danh sách mã
  con theo thứ tự. Không đổi `version` vì chỉ thêm trường; dữ liệu cũ không có trường này vẫn đọc được.
- Dữ liệu đọc từ trình duyệt không tin cậy: chỉ giữ khóa và mã đúng dạng, giới hạn số khóa (10.000) và độ dài mỗi
  danh sách (1.000); sai thì bỏ phần đó.
- Danh sách của cha đã xóa nằm lại trong giới hạn trên, không ảnh hưởng hiển thị **(AI chọn)**.

## Thành phần giao diện

- **Mới, cần chủ dự án duyệt:** `ReorderHandle` (module Dự án, `components/`): `label`, `onMove(delta: -1 | 1)`,
  `onDragStart`; nút tay nắm có `aria-label`, tooltip và phím mũi tên. Dùng ở Danh sách và Gantt, đủ hai nơi nên
  dựng sẵn. Kèm hook `useReorder` tính vị trí thả cho hai view này.
- **Mới, cần chủ dự án duyệt:** `ResetOrderButton` (module Dự án, `components/`): dùng chung ba view, chứa nút và
  hộp xác nhận (`Button`, `Dialog` có sẵn).
- Logic thuần ở `domain/order.ts`: `orderTree`, `moveWithin`, kiểm thử bằng Vitest.

## Dữ liệu, Cloudflare, an toàn

Không đổi database, API, migration. Không thêm thư viện. Cloudflare gói Free: không tác động. Dữ liệu trình duyệt
được kiểm như trên.

## Không làm, kiểm thử, tài liệu

- Không làm: nút đặt lại riêng từng cha; thứ tự theo tài khoản hay đồng bộ nhiều thiết bị; kéo đổi cha ở Danh sách và Gantt; giao diện điện
  thoại; Lịch tháng.
- Test trước: sắp theo ngày và hòa; thứ tự tay, mục mới ở cuối, mã lạ bị bỏ; `moveWithin` khi lọc; đọc dữ liệu
  trình duyệt hỏng; đặt lại chỉ trong phạm vi, vô hiệu khi không có gì để đặt lại, hủy ở hộp xác nhận thì giữ nguyên; kéo và phím ở Danh sách, Gantt; Mindmap thả giữa các node; thanh bên, Mục con theo cùng thứ tự.
- Kiểm trên trình duyệt (database local, máy tính, sáng và tối): kéo thật ở ba view, tải lại còn nguyên, đổi ngày
  thì xếp lại.
- Cập nhật `BRD_myPM.md` (3.4, 3.7, mục mới về thứ tự), `UI-DESIGN.md` (mục 4, 5.0, 8), `TRACEABILITY.md`,
  `CHANGE_LOGS.md`, `version.json`.
