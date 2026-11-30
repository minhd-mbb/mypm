# BRD — Trạng thái trong module Quản lý dự án

| | |
|---|---|
| Cập nhật | 2026-11-28 |
| Tài liệu tổng | [BRD_myPM.md](BRD_myPM.md) |
| Yêu cầu | REQ-20261128-22, REQ-20261128-23 |
| Hiện trạng | **Đã làm** trong mã ngày 2026-11-28 |

## 1. Trạng thái và cờ ưu tiên

Mỗi mục có **một trạng thái** và **cờ Urgent** (bật hoặc tắt). Một mục có thể vừa In Progress vừa
Urgent.

| Mã | Trạng thái | Màu | Thay cho |
|---|---|---|---|
| `todo` | To Do | Pastel grey | Chưa làm |
| `in_progress` | In Progress | Pastel blue | Đang làm |
| `done` | Done | Pastel green | Hoàn thành |
| `cancelled` | Cancelled | Pastel yellow | Mới |
| `pending` | Hold | Pastel violet | Mới |

Ngày 2026-11-28: đổi màu To Do và Cancelled cho nhau; Pending đổi tên thành **Hold** (mã lưu giữ
`pending`). Trên Danh sách mỗi trạng thái có chữ chỉ thị: T, P, D, C, H.

| Cờ | Màu |
|---|---|
| Urgent | Pastel pink |

Mã màu cụ thể (sáng và tối) ở `UI-DESIGN.md` mục 1.4; trạng thái luôn kèm icon hoặc chữ (mục 5.2).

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
| ST-03 | Mục cha không đổi thủ công được sang In Progress, Done, Hold; ba trạng thái này tính từ cấp dưới |
| ST-04 | To Do và Cancelled đổi được ở **mục bất kỳ**; khi đó toàn bộ cấp dưới chuyển sang cùng trạng thái |
| ST-05 | Khi tính trạng thái cha, không tính các con Cancelled |
| ST-06 | Cha là Done, Hold, Cancelled hoặc To Do khi tất cả con (được tính) có đúng trạng thái đó |
| ST-07 | Cha là In Progress khi các con được tính có trạng thái khác nhau, kể cả To Do lẫn Hold (Q4) |
| ST-08 | Urgent là cờ riêng, không phải trạng thái, không tham gia tính trạng thái cha |
| ST-09 | Đặt To Do hoặc Cancelled ở mục cha: hỏi xác nhận, nêu số mục sẽ bị đổi (gồm cả mục đã Done), cho hoàn tác ngay sau đó (Q6) |
| ST-10 | Bật cờ Urgent ở mục cha: bật cho mục đó và mọi cấp dưới chưa Done, chưa Cancelled. Tắt cờ ở cha thì tắt cả cấp dưới (Q7) |
| ST-11 | Cờ Urgent của con không bật cờ của cha; cha có thể hiện số mục con đang Urgent (Q11) |
| ST-12 | Mục Cancelled không tính vào ngày và tiến độ của cha. Nếu mọi con đều Cancelled thì ngày của cha tính từ tất cả con như BR-01 (Q9) |
| ST-13 | Mục cha bị chuyển hết con đi trở thành mục cuối nhánh và giữ trạng thái đã tính gần nhất (Q10) |
| ST-14 | Mục Done hoặc Cancelled đang có cờ Urgent: giữ cờ nhưng không hiện, không đếm, không bật tắt được; mở lại thì hiện lại |
| ST-15 | Mục cha không còn mục cuối nhánh nào để tính (đều Cancelled) thì % và tiến độ hiện `—`. Mục cuối nhánh Cancelled vẫn hiện % đã lưu. Mục cha kiểu này mất con cuối cùng thì % là 0 |
| ST-16 | Hoàn tác của ST-09 giữ 10 giây, dừng đếm khi trỏ hoặc focus vào; mất khi có thay đổi dữ liệu khác, tải lại trang hoặc rời module. Chỉ thao tác gần nhất |
| ST-17 | Đổi trạng thái mục cuối nhánh làm % đổi theo và ngược lại (BR-11). Đặt To Do cho cả nhánh đưa % về 0; Cancelled giữ %; Hoàn tác trả cả trạng thái và % |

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
| Hold, Hold | Hold |
| In Progress, In Progress | In Progress |
| To Do, Done | In Progress |
| To Do, Hold | In Progress |
| Done, Hold | In Progress (Q3) |

### Thay đổi so với yêu cầu ban đầu

- Urgent ban đầu là trạng thái; đã tách thành cờ ưu tiên (Q8).
- Yêu cầu ban đầu "con Hold không ảnh hưởng trạng thái cấp trên" được thay bằng ST-07: To Do lẫn
  Hold cho cha In Progress (Q4). Hold chỉ truyền lên cha khi mọi con được tính đều Hold.
- Câu hỏi về cha khi con lẫn Hold và Urgent (Q5) không còn xảy ra vì Urgent không còn là trạng thái.

## 4. Thiết kế

[Thiết kế trạng thái và Urgent](../docs/superpowers/specs/2026-11-28-trang-thai-va-urgent-design.md).
