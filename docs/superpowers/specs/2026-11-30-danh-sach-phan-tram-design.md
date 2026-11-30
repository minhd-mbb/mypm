# Thiết kế: cột % hoàn thành và ô nhập gọn ở Danh sách

Ngày 2026-11-30. Trạng thái: **đã duyệt**. Yêu cầu: REQ-20261130-01. Chữ **(AI chọn)** đánh dấu điểm AI tự
quyết, cần xem khi duyệt.

## 1. Mục đích

Ở màn hình Danh sách:

1. Phần trống dưới bảng vẫn có đường kẻ ngang như các dòng dữ liệu.
2. Ô ngày trông như chữ thường; viền và icon lịch chỉ hiện khi sắp sửa.
3. Thêm cột **%** hoàn thành, nhập ở mục cuối nhánh, cộng dồn lên mục cha, là giá trị của thanh Tiến độ.

**Không làm:** kéo thanh Tiến độ để đổi %; hiện % trên Lịch tháng, Mindmap; nhập % khi tạo mục hoặc thêm
nhiều mục; lịch sử tiến độ; Hoàn tác cho việc đổi %.

## 2. Phương án đã cân nhắc

### 2.1. % và trạng thái của mục cuối nhánh

| Cách | Mô tả | Đánh đổi |
|---|---|---|
| **A (chủ dự án chọn)** | Liên kết hai chiều | Không mâu thuẫn; sửa một ô có thể đổi ô kia |
| B | Chỉ chọn Done thì % thành 100 | Có thể 100% mà vẫn To Do |
| C | Độc lập | Dễ mâu thuẫn |

### 2.2. Cộng % lên mục cha

| Cách | Mô tả | Đánh đổi |
|---|---|---|
| **1 (chủ dự án chọn)** | Trung bình các mục cuối nhánh, tính theo số ngày | Đúng khối lượng; đổi ngày thì % mục cha đổi |
| 2 | Trung bình đều các mục cuối nhánh | Việc ngắn nặng bằng việc dài |
| 3 | Trung bình đều các con trực tiếp, từng cấp | Nhánh ít con nặng hơn |

## 3. Quy tắc %

`%` là số nguyên 0–100, thay quy tắc BR-03 cũ (đếm mục Done).

### 3.1. Mục cuối nhánh

| Thao tác | % | Trạng thái |
|---|---|---|
| Chọn Done | 100 | Done |
| Chọn To Do | 0 | To Do |
| Chọn In Progress, Hold từ Done | 99 | Trạng thái vừa chọn |
| Chọn In Progress, Hold từ trạng thái khác | Giữ | Trạng thái vừa chọn |
| Chọn Cancelled | Giữ | Cancelled |
| Nhập 100 | 100 | Done |
| Nhập 1–99 khi To Do hoặc Done | Giá trị nhập | In Progress |
| Nhập 1–99 khi In Progress hoặc Hold | Giá trị nhập | Giữ |
| Nhập 0 khi Done | 0 | To Do |
| Nhập 0 khi trạng thái khác | 0 | Giữ |

- "Giữ" là giữ số **đang hiển thị** trước thao tác.
- Cancelled: ô % **không sửa được**, vẫn hiện số đã lưu; thanh Tiến độ hiện cùng số đó **(AI chọn;** hiện nay
  mục lá Cancelled hiện `—`**)**. Mục này không tính vào % của cha.
- Giá trị hiển thị luôn suy theo trạng thái: Done là 100, To Do là 0, In Progress và Hold tối đa 99. Nhờ vậy dữ
  liệu đang có và thay đổi từ tab còn chạy bản cũ không gây mâu thuẫn **(AI chọn)**.

### 3.2. Mục cha

- `% = Σ(% × số ngày) / Σ số ngày` trên mọi mục cuối nhánh bên dưới được tính (bỏ mục Cancelled và nhánh
  Cancelled).
- Làm tròn tới số nguyên. Còn mục chưa đạt 100 thì tối đa **99**; có mục lớn hơn 0 thì tối thiểu **1**
  **(AI chọn)**.
- Không còn mục nào để tính: cột % và Tiến độ hiện `—` (ST-15).
- Không sửa được; hiện dạng chữ, trỏ vào không có viền.
- Đặt To Do cho cả nhánh: mọi mục về 0. Đặt Cancelled: giữ %. **Hoàn tác** trả lại cả trạng thái và %.
- Mục cha mất con cuối cùng (xóa, chuyển đi) giữ % đã tính, cùng với ngày và trạng thái (BR-08); không còn gì để
  tính (đều Cancelled) thì về 0 **(AI chọn)**.

**Ví dụ.** Task A có 2 subtask 1 ngày, đều 100%; Task B 8 ngày, 0%. Epic = 200 / 10 = **20%**.

## 4. Giao diện

```text
TT   Công việc        Trạng thái  Bắt đầu     Kết thúc    Số ngày    %      Tiến độ
1    ▾ Epic           T P D C H   20/11/2026  29/11/2026       10    20%    ██░░░░░░░░
1.1    Task B         T P D C H   22/11/2026 [29/11/2026 📅]    8   [ 0 %]  ░░░░░░░░░░   ← ô đang trỏ
─────────────────────────────────────────────────────────────────────────────────────
─────────────────────────────────────────────────────────────────────────────────────
```

### 4.1. Ô gọn (ngày và %)

- Bình thường: không viền, không nền riêng, không icon lịch, không nút tăng giảm số.
- Trỏ chuột **hoặc focus bàn phím** vào chính ô đó: hiện viền, nền và icon lịch như hiện nay **(AI chọn** phần
  focus**)**. Ô không đổi kích thước.
- Màn hình cảm ứng rộng: chạm vào ô thì hiện viền.
- Chỉ áp dụng trong bảng Danh sách; bảng chi tiết giữ ô có viền.
- Firefox có thể vẫn hiện icon lịch vì không cho ẩn bằng CSS (giới hạn đã biết).
- Dùng một class chung trong `shared/styles`, không tạo component mới.

### 4.2. Cột % và Tiến độ

- Cột **%** nằm giữa Số ngày và Tiến độ, căn phải. Ẩn trên điện thoại như Số ngày, Tiến độ.
- Ô nhập nhận số nguyên 0–100, áp dụng khi Enter hoặc rời ô; giá trị sai thì trả lại giá trị cũ; Esc bỏ chữ
  đang gõ. Mở rộng `DurationInput` thành ô số dùng chung trong module (nhận `min`, `max`), không thêm component
  vào bộ dùng chung.
- Cột Tiến độ chỉ còn thanh, bỏ chữ `x%` vì đã có cột riêng **(AI chọn)**.
- Nhóm nhánh đang chọn: ô % theo quy tắc như các cột từ Trạng thái (ngoài nhóm để trống).
- **Bảng chi tiết** thêm ô **% hoàn thành** cạnh Số ngày (mục cha chỉ đọc), để điện thoại cũng nhập được
  **(AI chọn)**. Dòng "x/y mục cuối nhánh đã xong" giữ nguyên.
- Gantt: dải tiến độ của mục cha tự theo giá trị mới.

### 4.3. Đường kẻ ở phần trống

- Bảng ngắn hơn khung: phần còn lại vẽ đường kẻ ngang cùng màu, cùng khoảng cách với dòng dữ liệu, hết chiều
  rộng bảng; không có đường kẻ dọc, không phản ứng khi trỏ.
- Chiều cao dòng được đặt cố định (riêng cho cảm ứng) để đường kẻ khớp; vẽ bằng CSS, không tạo dòng giả trong
  bảng nên trình đọc màn hình không thấy **(AI chọn)**.
- Đang báo "không có mục nào khớp bộ lọc" thì thông báo phủ lên như hiện nay.

## 5. Dữ liệu và API

- Cột mới `items.progress`: số nguyên, không rỗng, mặc định 0, ràng buộc 0–100. Migration `0005` kèm file
  rollback; không sửa dữ liệu có sẵn (mục 3.1 suy ra đúng giá trị).
- `Item.progress` là tùy chọn, vắng nghĩa là 0. `PatchFields` thêm `progress`; API kiểm số nguyên 0–100.
- Đọc, ghi, so khác biệt, kiểm dữ liệu, nạp dữ liệu mẫu và Hoàn tác xóa đều mang theo `progress`.
- Quy tắc đặt trong `domain/`. API chỉ kiểm khoảng giá trị, không kiểm khớp trạng thái, như với trạng thái mục
  cha hiện nay.
- Đổi % tự lưu như trạng thái (5 giây, tối đa 30 giây), đi chung gói với trạng thái.
- Dữ liệu mẫu: vài mục In Progress có % khác 0.

**Cloudflare:** không thêm request, truy vấn hay kết nối; CPU và bộ nhớ gần như không đổi (mỗi mục khác 0 thêm
khoảng 14 byte khi đọc).

**Triển khai:** gộp vào `main` là phát hành. Chủ dự án chạy `npm run db:migrate` lên Supabase **trước khi gộp**
([DEPLOY_CLOUDFLARE.md](../../DEPLOY_CLOUDFLARE.md)). Chỉ thêm cột nên bản cũ vẫn chạy.

## 6. Tài liệu cập nhật

BRD (BR-03, BR-04, ST-12, bảng views), BRD trạng thái, UI-DESIGN (mục 5, 8), DATA_WRITE_POLICY, TRACEABILITY,
CHANGE_LOGS; đổi `version.json`.

## 7. Kiểm thử

- Vitest: bảng 3.1; ví dụ 3.2; chặn 99 và 1; Cancelled; đặt cả nhánh và Hoàn tác; mất con cuối.
- React Testing Library: nhập % ở Danh sách và bảng chi tiết; mục cha chỉ đọc.
- Database local: migration, rollback, đọc, ghi.
- Trình duyệt: ô gọn khi trỏ và focus, đường kẻ phần trống, sáng và tối, điện thoại.

## 8. Để người làm tự quyết

Tên hàm, cách chia file, giá trị CSS cụ thể theo token trong UI-DESIGN.
