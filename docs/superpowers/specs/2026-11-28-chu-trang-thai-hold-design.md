# Thiết kế — Chữ trạng thái, đổi màu, Pending thành Hold

| | |
|---|---|
| Ngày | 2026-11-28 |
| Yêu cầu | REQ-20261128-26 |
| Duyệt | Chờ chủ dự án duyệt |

Chỗ đánh dấu **(AI chọn)** chưa được bàn; xem lại khi duyệt.

## 1. Mục đích

Nhận ra trạng thái dễ hơn trên Danh sách: chữ chỉ thị thay cho dot, màu đồng nhất ở mọi cấp.

Ngoài phạm vi: quy tắc tính trạng thái, bảng chi tiết (ngoài tên và màu mới), cờ Urgent.

## 2. Các phương án

**Chữ chỉ thị** cho In Progress và Pending (yêu cầu ban đầu đều là P): A. I và P; B. P và P; C. P và H.
Chủ dự án chọn P và H, đồng thời đổi Pending thành **Hold** trên toàn ứng dụng.

**Mã lưu của trạng thái** khi đổi tên: giữ `pending` bên trong, chỉ đổi tên hiển thị (dữ liệu đã lưu
dùng tiếp, không cần chuyển đổi); hoặc đổi cả mã thành `hold` (phải chuyển đổi dữ liệu, bản cũ coi là
hỏng). Chọn **giữ `pending`**, vì mã này không hiển thị ở đâu **(AI chọn)**.

## 3. Thay đổi

### 3.1. Tên

`Pending` → **Hold** ở mọi nơi người dùng thấy: nhãn, tooltip, hộp thoại, chú giải, trình đọc màn
hình và tài liệu. Thứ tự giữ nguyên: To Do, In Progress, Done, Cancelled, Hold.

### 3.2. Màu (toàn ứng dụng)

To Do và Cancelled đổi bộ màu cho nhau, cả nền, chữ, viền, sáng và tối.

| | Sáng: nền / chữ / viền | Tối: nền / chữ / viền |
|---|---|---|
| To Do (xám) | `#E5E7EB` / `#4B5563` / `#667080` | `#2B3444` / `#CBD5E1` / `#94A3B8` |
| Cancelled (vàng) | `#FEF9C3` / `#713F12` / `#A16207` | `#4A3F0B` / `#FEF08A` / `#CA8A04` |

Cancelled vẫn mờ, gạch ngang tên và viền đứt như hiện nay.

### 3.3. Cột Trạng thái ở Danh sách

- Thay dot bằng chữ in hoa: To Do **T**, In Progress **P**, Done **D**, Cancelled **C**, Hold **H**.
- Chữ mang màu viền của trạng thái, không đậm (đổi ngày 2026-11-28 theo chủ dự án; viền To Do sáng
  thành `#667080` để đạt AA). Trạng thái hiện tại **gạch dưới**; không còn vòng.
- **Mọi chữ cùng độ đậm ở mọi cấp**, bỏ làm mờ chữ bị khóa ở mục cha. Chữ bị khóa chỉ khác ở con trỏ
  và tooltip "(tính từ cấp con)". Đây là nguyên nhân In Progress của Task trông khác Subtask.
- Giữ nguyên: bấm để đổi, tooltip hiện ngay, xác nhận và hoàn tác ở mục cha, vùng bấm.

### 3.4. Chú giải ở Danh sách

Bỏ dot. Mỗi tên trạng thái có chữ chỉ thị gạch chân và tô màu trạng thái; phần còn lại dùng màu chữ
thường: T̲o Do, In P̲rogress, D̲one, C̲ancelled, H̲old. Nhãn Urgent giữ nguyên.

Chú giải ở Gantt và Lịch vẫn là pill, nhận tên và màu mới **(AI chọn)**.

### 3.5. Tiếp cận

Chữ khác nhau nên không còn chỉ dựa vào màu; bỏ ngoại lệ dot trong `UI-DESIGN.md` 5.2. Tên đầy đủ vẫn
nêu bằng tooltip và `aria-label`.

## 4. Kiểm thử và tài liệu

- Test trước: nhãn Hold, chữ và gạch dưới ở cột, chú giải, không còn làm mờ.
- Kiểm trên trình duyệt: sáng và tối, bốn view; đo lại tương phản chữ trên nền dòng.
- Cập nhật `BRD_projects_status.md`, `BRD_myPM.md`, `UI-DESIGN.md` (1.4, 5.2), `README.md`,
  `TRACEABILITY.md`, `CHANGE_LOGS.md`, `version.json`.
