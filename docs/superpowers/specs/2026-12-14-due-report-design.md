# Báo cáo Hạn công việc — thiết kế

Ngày: 2026-12-14. Trạng thái: **đã duyệt** (2026-12-14).

## Mục đích

Mở một trang là biết việc nào đã trễ, sắp đến hạn hoặc đang bị kẹt, không phải tự đánh dấu (khác tab Today, Urgent).

## Vị trí

- Nằm trong module **Báo cáo** đã có ở menu bên trái; không thêm icon menu mới.
- Địa chỉ `/reports/due`. Hai tab **Hạn công việc | Check-in** (component `Tabs`). `/reports` mở tab Hạn công việc (hiện
  đang mở Check-in); liên kết `/reports/checkin` giữ nguyên.
- Cây bên trái như báo cáo check-in: chọn node bằng `?scope=`, áp dụng vùng khóa.

## Phạm vi mục được tính

- Epic, Task, Subtask **không có cấp dưới**, ở node đang chọn và bên dưới. Space, Project không tính dù chưa có con.
- Bỏ mục Done, Cancelled. Mục Hold vẫn được tính.
- Chỉ mục người dùng được xem (server đã lọc sẵn). Không gồm công việc lặp lại.

## Tiêu chí

"Hôm nay" theo giờ máy, tuần từ Thứ Hai đến Chủ nhật. Một mục có thể thuộc nhiều tiêu chí.

| # | Mã trên URL | Tên ô | Điều kiện |
|---|---|---|---|
| 1 | `overdue` | Quá hạn | Ngày kết thúc trước hôm nay |
| 2 | `today` | Hôm nay | Ngày kết thúc là hôm nay |
| 3 | `week` | Tuần này | Ngày kết thúc từ hôm nay đến Chủ nhật tuần này |
| 4 | `next-week` | Tuần sau | Ngày kết thúc trong tuần sau |
| 5 | `late-start` | Trễ bắt đầu | To Do và ngày bắt đầu trước hôm nay |
| 6 | `no-end` | Chưa có hạn | Không có ngày kết thúc |
| 7 | `at-risk` | Nguy cơ trễ | Hạn từ hôm nay đến hôm nay + 7 ngày và hoàn thành dưới **50%** |
| 8 | `hold` | Hold | Trạng thái Hold |
| 9 | `blocked` | Đang chờ | Mục, hoặc cấp trên của nó, có mục trước chưa Done, Cancelled |
| 10 | `stale` | Lâu không check-in | In Progress, đã bắt đầu từ 7 ngày trước trở lên (hoặc chưa có ngày bắt đầu), và **7 ngày gần nhất** chính bạn không check-in |

- Ngưỡng 1 tuần (mục 7, 10) do chủ dự án chốt. Mức 50% của mục 7 là đề xuất.
- Mục 10 chỉ tính mục người dùng có quyền sửa (Viewer không check-in được nên ô này là 0).

## Màn hình

```
[Hạn công việc] [Check-in]
(Quá hạn 3) (Hôm nay 2) (Tuần này 7) (Tuần sau 4) (Trễ bắt đầu 1)
(Chưa có hạn 5) (Nguy cơ trễ 2) (Hold 1) (Đang chờ 2) (Lâu không check-in 3)
------------------------------------------------------------------------
Task     Viết API đăng nhập   [In Progress] 40%   10/12  trễ 2 ngày làm việc
         Project A / Epic 1
```

- Ô là `ToolbarButton` có `aria-pressed`, mỗi lúc chọn một; mặc định Quá hạn; lựa chọn nằm trên URL (`?filter=`).
  Giá trị lạ thì về mặc định. Không cần component mới.
- Mỗi dòng: cấp, trạng thái, tên, Urgent, đường dẫn, %, ngày kết thúc, số ngày làm việc còn lại hoặc trễ (cách tính
  như card Today). Ô Đang chờ ghi thêm tên mục đang giữ.
- Sắp xếp: hạn gần trước, chưa có hạn xuống cuối, rồi theo tên.
- Bấm tên thì mở Chi tiết ở module Dự án, như nhật ký check-in. Trang chỉ xem, không sửa.
- Danh sách rỗng, đang tải, lỗi dùng `EmptyState`. Điện thoại: ô xuống hàng, thông tin dòng xếp dọc.

## Cách làm (Approaches)

| Cách | Được | Mất |
|---|---|---|
| **A. Tính trên trình duyệt** (chọn) | Dữ liệu cây đã tải sẵn; không thêm API, không migration; không tốn CPU Workers | Số liệu theo dữ liệu đang có trên máy |
| B. API báo cáo trên server | Hợp khi dữ liệu rất lớn | Thêm contract, quyền, test; tốn hạn mức CPU 10ms của gói Free mà chưa cần |

Check-in cho mục 10 dùng lại API đọc theo khoảng ngày của báo cáo check-in (một request khi mở trang). API trả tối đa
1000 lần mới nhất; vượt mức thì trang ghi chú rằng ô này có thể thừa mục. Nếu đọc lỗi thì chỉ ô này báo lỗi, chín ô
còn lại vẫn dùng được.

## Kiến trúc

- `modules/reports/domain/due.ts`: hàm thuần, nhận cây, hôm nay, node đang chọn, mục đang chờ và check-in; trả danh sách
  theo từng tiêu chí.
- `modules/reports/views/DueReportView.tsx`; thêm route ở `ReportsModule.tsx`.
- `modules/projects/index.ts` mở thêm những phần cần dùng (nhãn cấp, trạng thái, Urgent, %, ngày lễ, quyền, mục đang
  chờ). `domain/dependency.ts` thêm hàm kiểm mục đang chờ trên cây dựng sẵn, tránh dựng lại cây cho từng mục.

## Đánh giá

- Cloudflare gói Free: không thêm endpoint, chỉ thêm một lần đọc check-in khi mở trang.
- Bảo mật: chỉ đọc; quyền vẫn do server kiểm; tham số URL chỉ nhận giá trị đã biết.
- Dữ liệu: không đổi schema.

## Kiểm thử

Test đơn vị cho từng tiêu chí và ranh giới ngày (hôm nay, Chủ nhật, +7); test màn hình cho chọn ô, đổi node, trạng
thái rỗng và lỗi. Kiểm tay: máy tính, 375px, sáng và tối.

## Không làm lần này

Báo cáo việc đã hoàn thành, đúng hạn hay trễ (chưa lưu ngày hoàn thành); biểu đồ; lọc theo Assignee; xuất Excel;
tự chỉnh ngưỡng.
