# Thiết kế — Trạng thái mới và cờ Urgent

| | |
|---|---|
| Ngày | 2026-11-28 |
| Yêu cầu | REQ-20261128-22, REQ-20261128-23 |
| Quy tắc nghiệp vụ | [BRD_projects_status.md](../../../brd/BRD_projects_status.md), ST-01 đến ST-13 |
| Duyệt | Chủ dự án duyệt ngày 2026-11-28 |

Chỗ đánh dấu **(AI chọn)** là quyết định do AI đưa ra khi viết, chưa được bàn; xem lại khi duyệt.

## 1. Mục đích

Đổi sang 5 trạng thái và cờ Urgent theo BRD. Điều chủ dự án muốn nhận ra đầu tiên khi nhìn một dự
án: **việc Urgent chưa xong**. Done và Cancelled lùi xuống làm nền.

## 2. Mục tiêu và ngoài phạm vi

Mục tiêu: ST-01 đến ST-13 đúng ở mọi view; dữ liệu đang lưu trong trình duyệt vẫn dùng được; dùng
được ở 375px và 1366px, sáng và tối, bằng bàn phím.

Ngoài phạm vi: lọc hoặc sắp xếp theo trạng thái, Urgent; Kanban; lịch sử hoàn tác nhiều bước; đưa
phần còn lại của module về token màu (REQ-20261128-14); bật Urgent ngay trên dòng của view.

Coi là thất bại nếu: việc Urgent chưa xong bị chìm; trạng thái chỉ phân biệt bằng màu; hoàn tác ghi
đè thay đổi làm sau đó.

## 3. Ràng buộc

Theo `AGENTS.md`, `CODING_STANDARD_AI.md`, `UI-DESIGN.md`: quy tắc nghiệp vụ ở `domain/`, ghi dữ liệu
qua `store/`, không hex ngoài `tokens.css`, TDD.

## 4. Các phương án

| Phương án | Được | Mất |
|---|---|---|
| **1. Trạng thái cha tính khi đọc** | Cha và con không bao giờ lệch; chuyển cha tự đúng; ít sửa mã cũ | Giai đoạn 2 muốn lọc theo trạng thái cha trong database phải tính thêm |
| 2. Tính rồi lưu | Dữ liệu lưu sẵn trạng thái | Mọi thao tác ghi phải nhớ tính lại; sót một chỗ là sai dữ liệu |

**Chủ dự án chọn phương án 1**: mã hiện tại đã theo hướng này và nhu cầu truy vấn giai đoạn 2 chưa rõ.

## 5. Quyết định của chủ dự án

1. Mục đang Urgent chuyển Done hoặc Cancelled: **giữ cờ, ẩn đi**. Không hiện, không đếm; mở lại thì
   hiện lại. Nút bật tắt Urgent bị khóa trên mục đang Done hoặc Cancelled.
2. Làm nổi Urgent: **tô cả dòng** — nền hồng nhạt, vạch hồng bên trái, nhãn Urgent; Done và Cancelled
   mờ đi; thanh Gantt có viền hồng. Bảng màu ở mục 8.
3. Hoàn tác ST-09: thông báo có nút **Hoàn tác**, giữ **10 giây**, dừng đếm khi trỏ hoặc focus vào;
   mất khi hết giờ, bấm đóng hoặc có thay đổi dữ liệu khác. Chỉ thao tác gần nhất; tải lại trang là mất.
4. Không còn gì để tính tiến độ: hiện **`—`**, không có thanh; chi tiết ghi "Không có mục nào để tính
   tiến độ"; Gantt không tô tiến độ.

## 6. Dữ liệu và quy tắc

### 6.1. Kiểu và dữ liệu đã lưu

- `Status = 'todo' | 'in_progress' | 'done' | 'cancelled' | 'pending'`; nhãn To Do, In Progress, Done,
  Cancelled, Pending.
- `Item.urgent?: boolean`; không có nghĩa là tắt. `isItems` chỉ nhận `undefined` hoặc boolean.
- Giữ `version: 1`, không cần chuyển đổi.
- **Rủi ro rollback:** bản cũ đọc dữ liệu có `cancelled` hoặc `pending` sẽ coi là hỏng, quay về dữ liệu
  giả lập và có thể ghi đè. Chấp nhận được vì đang là dữ liệu giả lập **(AI chọn)**.
- Bỏ `STATUS_COLOR` khỏi `domain/`; màu thuộc về token.

### 6.2. Tính khi đọc (`buildTree`)

- Mục có con: lọc con trực tiếp khác Cancelled. Không còn con nào → Cancelled. Còn lại cùng một trạng
  thái → trạng thái đó. Khác nhau → In Progress.
- Ngày: từ các con khác Cancelled; mọi con Cancelled thì từ tất cả con (ST-12).
- Tiến độ: chỉ đếm mục cuối nhánh khác Cancelled. Tổng bằng 0 → không có tiến độ (`null`), không chia
  cho 0.
- `urgentShown` = cờ bật và trạng thái (đã tính) khác Done, Cancelled.
- `urgentCount` = số mục **ở mọi cấp bên dưới** có `urgentShown`, để nhánh đang đóng vẫn báo được
  việc gấp nằm sâu **(AI chọn)**.

### 6.3. Thao tác ghi

| Thao tác | Quy tắc |
|---|---|
| Đổi trạng thái mục cuối nhánh | Trạng thái bất kỳ (ST-02), không hỏi, không có hoàn tác |
| Đổi trạng thái mục cha | Chỉ To Do, Cancelled (ST-03, ST-04); hỏi xác nhận; ghi cho mục đó và mọi cấp dưới; giữ giá trị cũ để hoàn tác |
| Bật Urgent | Mục đó và mọi cấp dưới đang khác Done, Cancelled (ST-10) |
| Tắt Urgent | Mục đó và **mọi** cấp dưới, kể cả cờ đang ẩn; không hỏi, không hoàn tác **(AI chọn, theo ST-10)** |
| Đổi trạng thái nhánh | Không đụng tới cờ Urgent |
| Chuyển cha | Cha cũ hết con giữ trạng thái và ngày đã tính (ST-13, `moveItem` đã làm); cờ không đổi |
| Dời nhánh | Dời cả mục Cancelled (BR-05) |

`domain/` giữ các hàm thuần. Store thêm: `setSubtreeStatus`, `setUrgent`, `undo`, `dismissUndo`. Thông
tin hoàn tác nằm trong store nhưng **không lưu** xuống localStorage. Mọi thao tác ghi khác (sửa tên, mô
tả, trạng thái, ngày, dời, chuyển cha, Urgent, đặt lại) xóa thông tin hoàn tác. Hoàn tác chỉ trả lại
trạng thái của các mục đã đổi. Rời module Dự án thì bỏ hoàn tác **(AI chọn)**.

## 7. Giao diện

### 7.1. Chọn trạng thái và Urgent

- Ô trạng thái của mục cha không còn khóa: chọn được To Do, Cancelled. Giá trị đang tính (nếu khác hai
  giá trị này) hiện trong ô nhưng không chọn lại được. Một thành phần dùng chung cho Danh sách và chi
  tiết, gồm cả hộp xác nhận.
- Hộp xác nhận (dùng `Dialog`): "Chuyển N mục sang Cancelled?", nêu "trong đó M mục đã Done" nếu M > 0.
  N đếm mục trong nhánh (gồm chính nó) có trạng thái sẽ khác đi **(AI chọn)**. Nút: Hủy (focus sẵn),
  Chuyển.
- Mục cha đã hiện đúng To Do hoặc Cancelled thì chọn lại giá trị đó không làm gì, kể cả khi bên dưới
  còn mục Cancelled **(AI chọn)**.
- Urgent bật tắt trong bảng chi tiết, bằng nút có `aria-pressed`; khóa kèm lời giải thích khi mục Done
  hoặc Cancelled.

### 7.2. Hiển thị

| Nơi | Trạng thái | Urgent | Done, Cancelled |
|---|---|---|---|
| Danh sách | Ô chọn có pill (icon, nhãn); điện thoại chỉ icon | Nền hồng nhạt, vạch trái, nhãn (điện thoại: icon lửa); mục cha thêm số đếm | Chữ `text-muted`; Cancelled gạch ngang |
| Gantt | Thanh pastel, viền đậm, icon khi đủ chỗ; mục cha: thanh mảnh, tiến độ là dải màu viền ở đáy **(AI chọn)** | Viền hồng quanh thanh, icon lửa | Thanh mờ; Cancelled viền đứt |
| Lịch | Sự kiện pastel, viền, icon | Viền hồng, icon lửa | Mờ; Cancelled viền đứt |
| Mindmap | Icon trạng thái trên nút | Nền hồng nhạt, vạch trái, icon lửa; số đếm ở nút cha | Chữ `text-muted`; Cancelled gạch ngang |
| Mục con trong chi tiết | Icon | Như Danh sách | Như Danh sách |
| Chú giải | 5 trạng thái và Urgent | | |

- Mờ chữ bằng màu `text-muted`, không giảm opacity, để vẫn đạt AA. Thanh Gantt và lịch được giảm
  opacity vì chữ trạng thái đã có trong nhãn cho trình đọc màn hình.
- Khung thời gian Gantt tính từ **mọi** mục đang xem, không chỉ mục gốc: ngày của cha không còn bao mục
  Cancelled, nếu không thanh Cancelled có thể rơi ra ngoài khung.
- Nhãn cho trình đọc màn hình của thanh và sự kiện gồm trạng thái và Urgent.

### 7.3. Component

- `Toast` mới trong `shared/ui/` (đã đồng ý ở `UI-DESIGN.md` 5.0): `open`, `message`, `action`
  (`label`, `onClick`), `duration` mặc định 10000, `onClose`. Chưa làm: nhiều thông báo xếp chồng,
  kiểu lỗi và cảnh báo. Vị trí: góc dưới phải; điện thoại nằm trên thanh dưới, chừa vùng an toàn.
- **Đổi ngày 2026-11-28 (chủ dự án chọn):** thử thật cho thấy khi bảng chi tiết đang mở, bàn phím
  không tới được Toast và Esc đóng Toast trước. Vì vậy khi bảng mở, thông báo hoàn tác là một dải ở
  đáy bảng (`UndoBar`, F8 để tới, cùng luật 10 giây); bảng đóng thì dùng Toast. Chuyển giữa hai nơi
  thì đếm lại từ đầu **(AI chọn)**.
- Dựng trên **`@radix-ui/react-toast`** (thư viện mới, chủ dự án đồng ý ngày 2026-11-28): cùng họ với
  thư viện hộp thoại, có sẵn dừng đếm khi trỏ hoặc focus, thông báo cho trình đọc màn hình và phím tắt
  tới thông báo. Việc dùng bàn phím từ trong bảng chi tiết phải kiểm thật. Phương án tự viết bị loại vì
  phải tự lo phần tiếp cận.
- Riêng module Dự án: `StatusIcon`, `StatusPill`, `UrgentPill`, ô chọn trạng thái; thay `StatusDot`.
  Chưa đưa `StatusPill` ra `shared/` vì mới một module dùng **(AI chọn)**.

## 8. Token màu

Tên: `--color-status-<todo|progress|done|cancelled|pending>-<bg|text|border>`,
`--color-flag-urgent-<bg|text|border|tint>`. "border" thay cho "đặc" cũ; không còn chữ trắng trên màu.

| | Sáng: nền / chữ / viền | Tối: nền / chữ / viền | Icon Lucide |
|---|---|---|---|
| To Do | `#FEF9C3` / `#713F12` / `#A16207` | `#4A3F0B` / `#FEF08A` / `#CA8A04` | `Circle` |
| In Progress | `#DBEAFE` / `#1E40AF` / `#2563EB` | `#17315F` / `#BFDBFE` / `#60A5FA` | `CircleDashed` |
| Done | `#DCFCE7` / `#166534` / `#15803D` | `#12432A` / `#BBF7D0` / `#4ADE80` | `CircleCheck` |
| Cancelled | `#E5E7EB` / `#4B5563` / `#6B7280` | `#2B3444` / `#CBD5E1` / `#94A3B8` | `CircleX` |
| Pending | `#EDE9FE` / `#5B21B6` / `#7C3AED` | `#382564` / `#DDD6FE` / `#A78BFA` | `CirclePause` |
| Urgent | `#FCE7F3` / `#9D174D` / `#DB2777` | `#5B1638` / `#FBCFE8` / `#F472B6` | `Flame` |
| Nền dòng Urgent (tint) | `#FDF2F8` | `#2A1228` | |

Đã đo: chữ trên nền từ 6,1:1; viền trên nền trang từ 4,6:1; `text-muted` trên nền tint từ 4,9:1.

## 9. Dữ liệu giả lập

Thêm một số mục Cancelled, Pending và Urgent để thấy được trên màn hình; gán cố định sau khi sinh,
không đổi ngày và số lượng hiện có **(AI chọn)**. Dữ liệu đã lưu không tự đổi; muốn thấy phải đặt lại.

## 10. Kiểm thử

- Vitest: bảng ví dụ của BRD, ST-04, ST-05, ST-10, ST-12, ST-13, tiến độ `null`, hoàn tác, dữ liệu
  cũ không có `urgent`.
- React Testing Library: lựa chọn của mục cha, hộp xác nhận, `Toast` (10 giây, dừng đếm, đóng), khóa
  nút Urgent, hiển thị `—`.
- Thủ công: bốn view ở 375px và 1366px, sáng và tối, kéo thả đổi cha.

## 11. Tài liệu cập nhật cùng

`TRACEABILITY.md`; `BRD_myPM.md` (3.1, 3.2, 3.6); `BRD_projects_status.md` (mục 4 và hai khe hở đã
chốt); `UI-DESIGN.md` (1.4, 4, 5.0, 5.2, 8); `CHANGE_LOGS.md`; `version.json`.

## 12. Để người làm quyết

Chia file trong `domain/` và `components/`, tên hàm, cách gắn class cho FullCalendar và React Flow.
