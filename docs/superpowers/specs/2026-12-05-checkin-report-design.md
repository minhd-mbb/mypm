# Báo cáo check-in — thiết kế

Ngày 2026-12-05. Trạng thái: **đã duyệt** (2026-12-05). REQ-20261205-08. Bổ sung [thiết kế check-in](2026-12-02-checkin-design.md).
Chữ **(AI chọn)** là điểm AI tự quyết, chủ dự án xem lại khi duyệt.

## 1. Mục đích

Xem lại theo tuần hoặc tháng: ngày nào đã check-in công việc nào, bao nhiêu lần, ghi chú gì.

**Không làm đợt này:** màn tổng hợp riêng kiểu cách C, lần "đã làm" của việc lặp lại, xem check-in của người
khác, xuất file, biểu đồ, sửa hoặc xóa check-in từ báo cáo, giữ lịch sử của mục đã xóa.

## 2. Phương án

| Cách | Được / mất | Chọn |
|---|---|---|
| A. Nhật ký theo ngày | Đọc ghi chú tốt, khó thấy việc nào làm đều | Dùng cùng B |
| B. Bảng công việc × ngày | Thấy tần suất và ngày bỏ trống, ghi chú phải bấm mới thấy | **Chủ dự án chọn B + A** |
| C. Tổng theo Epic/Task | Thấy dồn sức vào đâu, không thấy từng ngày | Để sau |

## 3. Màn hình

Module mới **Báo cáo**: icon `ChartColumn` ở menu bên trái, giữa Dự án và Cài đặt **(AI chọn)**; địa chỉ
`/reports/checkin`. Đợt này chỉ có một báo cáo nên chưa có thanh bên riêng **(AI chọn)**.

```
Báo cáo check-in
[Tuần | Tháng]  [‹]  30/11 – 06/12/2026  [›]  [Hôm nay]
 9 lần check-in · 5 ngày có check-in · 2 công việc

 CÔNG VIỆC            T2  T3  T4  T5  T6  T7  CN   TỔNG
                      30  01  02  03  04  05  06
 Space Học tập / Project Luận văn
   Viết đề cương       1   ·   2   ·   2   ·   ·      5
 Space Học tập / Project Ngoại ngữ
   Học từ vựng         1   1   ·   1   1   ·   ·      4
 TỔNG                  2   1   2   1   3   0   0      9

 NHẬT KÝ   [Đang lọc: Viết đề cương · 04/12  ✕]
 Thứ Sáu 04/12/2026 · 2 lần
   15:30  Viết đề cương   sửa mục 2
   09:10  Viết đề cương   xong mục 1
```

### 3.1. Kỳ xem

- **Tuần** (mặc định **(AI chọn)**): Thứ Hai đến Chủ nhật. **Tháng**: ngày 1 đến cuối tháng.
- Nút lùi, tiến một kỳ; **Hôm nay** về kỳ chứa hôm nay.
- Kiểu xem và ngày mốc nằm trên URL, nên tải lại trang và nút Back giữ đúng kỳ **(AI chọn)**.
- Ngày và giờ tính theo giờ máy.

### 3.2. Ba con số

Tổng lần check-in, số ngày có check-in, số công việc có check-in. Tính cho cả kỳ, không đổi theo lọc nhật ký.

### 3.3. Bảng công việc × ngày (sửa 2026-12-05 theo yêu cầu của chủ dự án)

- Bảng dạng cây Space → Project → Epic → Task → Subtask, chỉ gồm mục có check-in trong kỳ (của mình hoặc cấp dưới).
- **Mở sẵn tới Task**; Subtask ẩn, bấm nút ở Task để xem. Mọi nhánh đều đóng mở được; đổi kỳ vẫn giữ.
- Số của mỗi hàng gồm của mục và **mọi cấp dưới**, ở mọi cấp **(AI chọn)**. Hàng Tổng và ba con số đếm mỗi lần
  check-in một lần.
- Mỗi cấp lùi 2 ký tự, đường chấm nhạt nối cha con. Tên mục có đường dẫn đầy đủ ở tooltip.
- Viền và nền tương phản cao hơn: đầu bảng nền đậm chữ trắng, viền `line-contrast`, ô có số có viền **(AI chọn)**.
- Cột **Tổng** theo hàng, hàng **Tổng** theo ngày. Xem Tháng thì cuộn ngang, cột tên đứng yên.

### 3.4. Nhật ký

- Nằm dưới bảng, nhóm theo ngày, ngày mới trước, trong ngày giờ mới trước. Mỗi dòng: giờ, tên mục, ghi chú.
- Bấm một **ô**, **tiêu đề ngày** hoặc **tên công việc** thì nhật ký lọc theo đó (cấp trên gồm cả cấp dưới); bấm lại hoặc **Bỏ lọc** thì hết lọc.
  Đổi kỳ thì hết lọc.
- Bấm tên mục trong nhật ký thì mở panel chi tiết của mục ở Dự án **(AI chọn)**.

### 3.5. Trạng thái

Đang tải; lỗi kèm **Thử lại**; kỳ không có gì: `Chưa có lần check-in nào trong kỳ này`. Báo cáo đọc lại khi đổi kỳ,
khi mở màn hình và khi tab hiện lại.

## 4. Quyền

- Chỉ check-in **của chính người đang đăng nhập**, kể cả Superadmin.
- Mục người đó không còn được cấp thì không hiện, kể cả ghi chú cũ (giống panel lịch sử). Server lọc.
- Viewer xem được check-in đã có của mình.

## 5. Dữ liệu và API

- Không đổi database, không migration. Dùng chỉ mục `(user_id, checked_at)` đã có.
- Mới: `GET /api/checkins/range?from=<ISO UTC>&to=<ISO UTC>` (`to` không tính) trả
  `{ rows: [{ id, itemId, at, note }], truncated }`, mới trước.
- `from < to`, cách nhau tối đa 32 ngày; sai thì 400. Tối đa 1000 dòng mới nhất; vượt thì `truncated: true` và màn hình
  báo `Chỉ tính 1000 lần mới nhất của kỳ này.` **(AI chọn)**
- Người dùng lấy từ phiên. Cần đăng nhập (401).

**Cloudflare gói Free:** mỗi lần xem một request, một truy vấn đọc (người không phải Superadmin thêm một truy vấn kiểm
quyền), một kết nối qua Hyperdrive. Không có subrequest khác, không hash, server không gộp số liệu (trình duyệt gộp).
Trường hợp xấu nhất 1000 dòng với ghi chú 500 ký tự là khoảng 1–2 MB; thực tế thường vài chục KB. CPU của trường hợp
xấu nhất chưa đo, cần đo sau khi phát hành.

## 6. Thành phần giao diện (cần chủ dự án duyệt)

- **Mới:** `CheckInGrid` (bảng công việc × ngày) và `CheckInJournal` (nhật ký), đặt trong module Báo cáo, chưa đưa vào
  bộ dùng chung vì mới dùng một nơi.
- **Dùng lại:** `ModuleFrame`, `SegmentedControl`, `Button`, `Tooltip`, `EmptyState`. Không thêm thư viện.
- Không tái dùng `RecurringWeek`: khung ngày và nội dung ô khác hẳn.

## 7. Kiến trúc

- `src/modules/reports/` (`index.ts`, `domain/`, `store/`, `sync/`, `components/`, `views/`); thêm vào
  `src/app/modules.ts`.
- Cây công việc lấy từ module Dự án qua `index.ts` của nó.
- API thêm vào `server/checkin/`.

## 8. Hạn chế đã biết

- Xóa công việc thì check-in của nó mất theo, nên số liệu các kỳ trước giảm. Giữ nguyên đợt này.
- Mục chuyển sang Project khác thì check-in cũ hiện dưới Project mới.

## 9. Kiểm thử và tài liệu

- Test trước: gộp theo ngày giờ máy và tính kỳ (tuần, tháng, qua năm); API (khoảng ngày sai, giới hạn 1000, chỉ của
  mình, mục mất quyền, chưa đăng nhập); giao diện (đổi kỳ, ba con số, bảng, lọc nhật ký, rỗng, lỗi).
- Cập nhật BRD, `UI-DESIGN.md`, `docs/DATA_WRITE_POLICY.md` nếu cần, `TRACEABILITY.md`, `CHANGE_LOGS.md`,
  `version.json`.
