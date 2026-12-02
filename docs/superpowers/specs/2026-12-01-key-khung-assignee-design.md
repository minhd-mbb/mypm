# Thiết kế ngắn (đợt A): Project key dài hơn, nút khoanh khung ở Danh sách, Assignee

Ngày 2026-12-01. Trạng thái: **đã duyệt** (chủ dự án duyệt ngày 2026-12-01). Chữ **(AI chọn)** đánh dấu điểm AI tự quyết hoặc đề xuất mà chủ dự
án chưa sửa; xem lại khi duyệt.

## Mục đích

Đặt Project key dễ nhớ hơn, xem tập trung một nhánh mà không làm đổi việc đóng mở, và ghi được người phụ trách.

Đây là đợt A trong bốn đợt **(AI chọn thứ tự)**: A (tài liệu này), B kéo thả thứ tự, C check-in, D công việc lặp
lại trên Lịch. Mỗi đợt có thiết kế riêng.

## Phương án

| Mở, đóng từng nhánh ở Danh sách sau khi bỏ chức năng của mũi tên | Đánh đổi | Chọn |
|---|---|---|
| **Chỉ bấm chỗ trống ở cột Công việc** | Không mở đóng từng nhánh bằng bàn phím được (còn "Mở đến") | Chủ dự án |
| Thêm nút số mục con sau tên | Thêm một phần tử trên mỗi mục cha | |

Key và Assignee chỉ có một cách hợp lý: đổi ràng buộc của cột `code` và thêm một cột chữ vào `items`. Bảng người
dùng riêng cho Assignee bị loại vì yêu cầu là gõ tự do.

## Yêu cầu

### 1. Project key

- Project key: 1–12 ký tự `A–Z`, `0–9`. Cho phép bắt đầu bằng số hoặc toàn số **(AI chọn)**.
- Ô nhập tự đổi sang chữ hoa và bỏ mọi ký tự khác, gồm khoảng trắng.
- Space key giữ nguyên: `A–Z`, 1–8 ký tự **(AI chọn)**.
- Giữ quy tắc cũ: duy nhất chung cho Space và Project, key đã dùng không cấp lại, chưa sửa được key.
- Giao diện, API và database kiểm cùng một quy tắc theo cấp.

### 2. Nút khoanh khung ở Danh sách

- Nút đầu tên mục có cấp dưới chỉ bật, tắt khung; **không** mở, đóng nhánh.
- Đổi hình mũi tên thành icon khung (`SquareDashed`), có `aria-pressed` và tooltip, để không bị hiểu là mở, đóng
  **(AI chọn)**.
- Mở, đóng nhánh: bấm chỗ trống ở cột Công việc, hoặc "Mở đến".
- Khung bao mục đó và mọi cấp dưới đang hiện; nhánh đang đóng thì khung bao một dòng **(AI chọn)**. Dòng ngoài
  khung để trống từ cột Trạng thái (như hiện nay).
- Trở về bình thường khi: bấm lại nút; hoặc bấm bất cứ chỗ nào trên một dòng ngoài khung (thao tác của cú bấm
  vẫn chạy). Bấm nút khung của mục ngoài khung, hoặc của mục con trong khung, thì khung chuyển sang mục đó.
- Bấm trong khung (đổi trạng thái, ngày, mở đóng nhánh con hay chính mục đang khoanh) giữ nguyên khung
  **(AI chọn)**.
- Bấm ngoài bảng (thanh công cụ, thanh bên) không bỏ khung, trừ "Mở đến" và đổi phạm vi như hiện nay
  **(AI chọn)**.
- Vẫn nhớ nhóm đang khoanh trên trình duyệt như hiện nay.
- Gantt, Mindmap, thanh bên giữ nút mũi tên mở, đóng.
- Không thêm dấu hiệu nhánh đang đóng hay mở **(AI chọn)**.

### 3. Assignee

- Ô **Assignee** trong bảng chi tiết của mọi mục từ Space đến Subtask, nằm dưới ô Tên **(AI chọn vị trí)**.
- Gõ tự do, tối đa 100 ký tự, để trống được; bỏ khoảng trắng đầu cuối khi lưu **(AI chọn)**.
- Lưu như Tên, Mô tả: nút **Save**, **Reset**, hỏi khi đóng bảng còn chữ chưa lưu **(AI chọn)**.
- Mỗi mục một giá trị riêng; không kế thừa, không cộng dồn lên cấp cha **(AI chọn)**.
- Chưa có ở bảng thêm mới, cột Danh sách, tìm kiếm hay bộ lọc **(AI chọn)**.

## Dữ liệu và phát hành

- Migration `0006` (kèm `.down.sql`): thêm `items.assignee text not null default ''` có ràng buộc độ dài; đổi
  `items_code_check` theo cấp.
- Chủ dự án migrate Supabase **trước** khi push `main`. Bản đang chạy vẫn hoạt động với schema mới.
- Rollback migration sẽ không chạy được nếu đã có Project key chứa số hoặc dài hơn 8 ký tự; phải xử lý các key đó
  trước.
- Cloudflare gói Free: không thêm endpoint hay truy vấn; phản hồi đọc thêm một trường khi có giá trị.
- An toàn: Assignee kiểm độ dài và ký tự ở server, ghi bằng tham số, hiển thị dạng chữ. Chỉ dùng dữ liệu giả lập.
- Không thêm thư viện, không có component mới.

## Không làm, kiểm thử, tài liệu

- Giao diện điện thoại: chủ dự án sẽ thiết kế riêng ở giai đoạn sau; đợt này không chỉnh và không nghiệm thu ở
  375px.
- Test trước (TDD): quy tắc key theo cấp, ô nhập key, schema API, ràng buộc database; hành vi nút khung và sửa các
  test cũ dựa vào mũi tên mở nhánh; lưu, bỏ, đọc lại Assignee.
- Kiểm trên trình duyệt với database local, khổ máy tính, sáng và tối.
- Cập nhật `BRD_myPM.md` (3.1, 3.1.1, 3.3, 3.4, THEM-03), `UI-DESIGN.md` (mục 4, 8), `DATA_WRITE_POLICY.md`,
  `TRACEABILITY.md`, `CHANGE_LOGS.md`, `version.json`.
