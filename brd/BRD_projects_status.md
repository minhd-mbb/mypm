# BRD — Trạng thái trong module Quản lý dự án

| | |
|---|---|
| Cập nhật | 2026-11-28 |
| Tài liệu tổng | [BRD_myPM.md](BRD_myPM.md) |
| Yêu cầu | REQ-20261128-22, REQ-20261128-23 |
| Hiện trạng | **Quy tắc đã chốt ngày 2026-11-28, chưa làm trong mã** |

## 1. Trạng thái và cờ ưu tiên

Mỗi mục có **một trạng thái** và **cờ Urgent** (bật hoặc tắt). Một mục có thể vừa In Progress vừa
Urgent.

| Mã đề xuất | Trạng thái | Màu | Thay cho |
|---|---|---|---|
| `todo` | To Do | Pastel yellow | Chưa làm |
| `in_progress` | In Progress | Pastel blue | Đang làm |
| `done` | Done | Pastel green | Hoàn thành |
| `cancelled` | Cancelled | Pastel grey | Mới |
| `pending` | Pending | Pastel violet | Mới |

| Cờ | Màu |
|---|---|
| Urgent | Pastel pink |

Mã màu cụ thể (sáng và tối) chốt ở bước thiết kế, phải đạt tương phản WCAG AA và vẫn phân biệt được
không chỉ bằng màu (`UI-DESIGN.md` mục 5.2).

## 2. Định nghĩa

- **Mục cuối nhánh:** mục không có mục con (thường là Subtask; Task không có Subtask cũng là mục cuối
  nhánh).
- **Mục cha:** mục có ít nhất một mục con. Ví dụ Epic chỉ có Task thì trạng thái Epic tính từ các
  Task, trạng thái Project tính từ các Epic.

## 3. Quy tắc đã chốt

| Mã | Quy tắc |
|---|---|
| ST-01 | Khi trạng thái mục cuối nhánh thay đổi, trạng thái các cấp trên thay đổi theo, lần lượt từ dưới lên |
| ST-02 | Mục cuối nhánh đổi được sang trạng thái bất kỳ |
| ST-03 | Mục cha không đổi thủ công được sang In Progress, Done, Pending; ba trạng thái này tính từ cấp dưới |
| ST-04 | To Do và Cancelled đổi được ở **mục bất kỳ**; khi đó toàn bộ cấp dưới chuyển sang cùng trạng thái |
| ST-05 | Khi tính trạng thái cha, không tính các con Cancelled |
| ST-06 | Cha là Done, Pending, Cancelled hoặc To Do khi tất cả con (được tính) có đúng trạng thái đó |
| ST-07 | Cha là In Progress khi các con được tính có trạng thái khác nhau, kể cả To Do lẫn Pending (Q4) |
| ST-08 | Urgent là cờ riêng, không phải trạng thái, không tham gia tính trạng thái cha |
| ST-09 | Đặt To Do hoặc Cancelled ở mục cha: hỏi xác nhận, nêu số mục sẽ bị đổi (gồm cả mục đã Done), cho hoàn tác ngay sau đó (Q6) |
| ST-10 | Bật cờ Urgent ở mục cha: bật cho mục đó và mọi cấp dưới chưa Done, chưa Cancelled. Tắt cờ ở cha thì tắt cả cấp dưới (Q7) |
| ST-11 | Cờ Urgent của con không bật cờ của cha; cha có thể hiện số mục con đang Urgent (Q11) |
| ST-12 | Mục Cancelled không tính vào ngày và tiến độ của cha. Nếu mọi con đều Cancelled thì ngày của cha tính từ tất cả con như BR-01 (Q9) |
| ST-13 | Mục cha bị chuyển hết con đi trở thành mục cuối nhánh và giữ trạng thái đã tính gần nhất (Q10) |

### Thứ tự tính

Áp cho một mục cha, xét các con trực tiếp:

1. Tất cả con đều Cancelled → **Cancelled**.
2. Bỏ các con Cancelled. Các con còn lại cùng một trạng thái → cha có **trạng thái đó**.
3. Ngược lại → **In Progress**.

### Ví dụ

| Trạng thái các con | Cha |
|---|---|
| Cancelled, Cancelled | Cancelled |
| Done, Done, Cancelled | Done |
| To Do, To Do | To Do |
| Pending, Pending | Pending |
| In Progress, In Progress | In Progress |
| To Do, Done | In Progress |
| To Do, Pending | In Progress |
| Done, Pending | In Progress (Q3) |

### Thay đổi so với yêu cầu ban đầu

- Urgent ban đầu là trạng thái; đã tách thành cờ ưu tiên (Q8).
- Yêu cầu ban đầu "con Pending không ảnh hưởng trạng thái cấp trên" được thay bằng ST-07: To Do lẫn
  Pending cho cha In Progress (Q4). Pending chỉ truyền lên cha khi mọi con được tính đều Pending.
- Câu hỏi về cha khi con lẫn Pending và Urgent (Q5) không còn xảy ra vì Urgent không còn là trạng thái.

## 4. Chi tiết để chốt ở bước thiết kế

- Cách hiển thị tiến độ khi mọi mục con đều Cancelled (không còn mục nào để tính).
- Cách hoàn tác ở ST-09 (thông báo có nút hoàn tác, thời gian giữ). Cần component `Toast`, đã được
  đồng ý trong `UI-DESIGN.md` mục 5.0 nhưng chưa dựng.
- Mã màu cụ thể cho 5 trạng thái và cờ Urgent.

## 5. Ảnh hưởng khi thực hiện

- Kiểu dữ liệu (thêm cờ Urgent), kiểm tra dữ liệu đã lưu và dữ liệu giả lập
  (`modules/projects/domain/`).
- Dữ liệu đã lưu trong trình duyệt: giữ ba mã cũ; mục chưa có cờ Urgent được coi là tắt.
- Mọi nơi hiển thị hoặc chọn trạng thái; token màu (`UI-DESIGN.md` mục 1.4).
- Kéo thả, chuyển mục sang cha khác phải tính lại trạng thái.
