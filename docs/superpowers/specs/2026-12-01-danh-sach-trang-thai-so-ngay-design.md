# Thiết kế: thanh trượt %, sửa Số ngày, cột trạng thái ở Danh sách và thanh bên co giãn

Ngày 2026-12-01. Trạng thái: **đã duyệt** (2026-12-01). Yêu cầu: REQ-20261201-02. Chữ **(AI chọn)** đánh dấu điểm AI tự
quyết, cần xem khi duyệt.

## 1. Mục đích

Chỉnh tiến độ bằng chuột, sửa Số ngày ngay trên Danh sách, nhìn trạng thái rõ hơn, bảng vừa khung cửa sổ và
thu hẹp được thanh bên.

**Không làm:** vòng xoay; đổi ô % ở bảng chi tiết; đổi quy tắc %, trạng thái, ngày; đổi Gantt, Lịch tháng,
Mindmap; đổi bố cục Danh sách trên điện thoại ngoài việc xuống dòng tên.

## 2. Phương án đã cân nhắc

| Việc | Phương án | Đánh đổi | Chọn |
|---|---|---|---|
| Chọn % bằng chuột | Vòng xoay tự vẽ | Đúng kiểu núm volume, nhiều mã | |
| | **Thanh trượt ngang của trình duyệt** | Gọn, ít mã, sẵn bàn phím và cảm ứng | Chủ dự án |
| Khung chứa thanh trượt | **Thêm `@radix-ui/react-popover`** | Thêm một thư viện cùng bộ đang dùng | Chủ dự án |
| | `Dialog` có sẵn | Không thêm thư viện, che bảng | |
| Sửa Số ngày | Chỉ mục thấp nhất | Giống cột % | |
| | **Mọi mục** | Giữ BR-09, BR-10: mục cha co giãn cấp dưới | Chủ dự án |
| Bảng vừa khung | **Cột có độ rộng đặt sẵn, thu gọn, tên xuống dòng, có độ rộng tối thiểu** | Phải chỉnh số cho từng cột | AI chọn |
| | Trình duyệt tự chia cột | Cột nhảy khi mở, đóng nhánh | |

## 3. Thanh trượt % (`PercentSlider`, component dùng chung mới)

- Đặt ở `src/shared/ui/`, không phụ thuộc module. Tham số: `value` (0–100), `label` (tên cho trình đọc màn
  hình), `onCommit(value)`; bước nhảy 10 **(AI chọn** tên và tham số**)**.
- Ở Danh sách, giá trị % của mục cuối nhánh chưa Cancelled thành nút, **thay ô nhập số**. Bấm mở khung nổi:

```text
 [40%]
 ┌────────────────────────────────────┐
 │ % hoàn thành                  40%  │
 │ ├───┼───┼───┼───●───┼───┼───┼───┤  │
 │ 0  10  20  30  40  50 …      100   │
 └────────────────────────────────────┘
```

- Mười một chốt 0–100 bấm được.
- Bấm chốt, bấm trên thanh hoặc thả chuột sau khi kéo: lưu và đóng khung. Trong lúc kéo chỉ đổi số hiển thị
  **(AI chọn)**, nên trạng thái không nhảy theo.
- Bàn phím: mũi tên đổi 10, Home/End về 0/100, Enter lưu. Esc hoặc bấm ra ngoài: bỏ, không lưu **(AI chọn)**.
- Giá trị lẻ (ví dụ 45%) vẫn hiện đúng số; chỉ đổi khi người dùng chọn, và luôn về bội số của 10. Nhập số lẻ ở
  bảng chi tiết.
- Quy tắc BR-11 giữ nguyên: chọn 100 thành Done, v.v.
- Mục cha và mục Cancelled: chữ, không bấm được, như hiện nay.

## 4. Danh sách

### 4.1. Cột

```text
TT  CÔNG VIỆC   TRẠNG THÁI    CHUYỂN TRẠNG THÁI  BẮT ĐẦU     KẾT THÚC    SỐ NGÀY    %    TIẾN ĐỘ
1   ▾ Epic     IN PROGRESS        T P D C H      20/11/2026  29/11/2026    [10]    20%   ██░░░░
1.1   Task A       DONE           T P D C H      20/11/2026  21/11/2026    [ 2]   [100%] ██████
      ─────
```

- **Trạng thái** (mới), bên trái **Chuyển trạng thái**: tên trạng thái hiện tại, viết hoa, căn giữa, không đậm.
  Đậm khi In Progress, Hold, hoặc mục đang hiện cờ Urgent. Áp dụng cho mọi cấp, không riêng Task; màu chữ
  thường **(AI chọn** hai điểm này**)**.
- **Chuyển trạng thái**: cột chữ T, P, D, C, H hiện nay, đổi tên.
- Nhóm nhánh đang chọn: hai cột này theo quy tắc hiện có (ngoài nhóm để trống).
- Điện thoại: ẩn cả hai, vẫn dùng icon cạnh tên.

### 4.2. Tên, tiêu đề, Số ngày

- Tên mục **Done** và **Cancelled** gạch giữa. Cancelled vẫn chữ mờ; Done giữ màu thường **(AI chọn)**. Chỉ ở
  Danh sách **(AI chọn)**.
- Tiêu đề mọi cột: căn giữa, viết hoa toàn bộ (bằng CSS, nội dung đọc cho trình đọc màn hình không đổi).
- **Số ngày**: ô nhập gọn như ô %, ở mọi cấp, nhận 1–3650, lưu khi Enter hoặc rời ô. Theo BR-09, BR-10: giữ
  ngày bắt đầu; mục cha thì cấp dưới co giãn, có Hoàn tác 10 giây. Ẩn trên điện thoại như hiện nay.

### 4.3. Vừa khung cửa sổ

- Các cột giữ tỷ lệ gần như hiện nay, thu hẹp bớt để chừa chỗ cho cột mới; cột Công việc nhận phần còn lại.
- Tên và tiêu đề dài tự xuống dòng; dòng cao thêm. Đường kẻ ở phần trống giữ chiều cao dòng cơ bản.
- Không có thanh trượt ngang khi khung bảng rộng từ khoảng **900px** (cảm ứng khoảng 1000px); hẹp hơn thì
  cuộn ngang trong khung **(AI chọn** ngưỡng, chỉnh theo thực tế trình duyệt**)**. Màn hình 1366px với thanh bên
  rộng nhất phải không cuộn ngang.

## 5. Thanh bên co giãn

- Từ 1024px trở lên: kéo mép phải của cây thư mục. Rộng nhất 256px (như hiện nay), hẹp nhất khoảng **160px**,
  đủ thấy từ đầu tiên của tên Epic (đo lại trên trình duyệt).
- Bàn phím: mép kéo focus được, mũi tên trái phải đổi 16px, Home/End về hẹp nhất, rộng nhất. Bấm đúp trả về
  rộng nhất **(AI chọn)**.
- Nhớ độ rộng trên trình duyệt; giá trị đọc lên được kiểm tra **(AI chọn)**.
- Tên dài cắt bằng dấu `…` như hiện nay.
- `ModuleFrame` thêm tham số bật co giãn; chỉ module Dự án bật **(AI chọn)**. Menu trượt trên màn hình hẹp không
  đổi.

## 6. Dữ liệu, an toàn, Cloudflare

Chỉ đổi giao diện: không đổi database, API, quy tắc ghi; không thêm request, truy vấn hay kết nối. Thư viện mới
duy nhất: `@radix-ui/react-popover` (chủ dự án đồng ý ngày 2026-12-01).

## 7. Tài liệu cập nhật

BRD (3.3, 3.4), UI-DESIGN (mục 2, 5.0, 5.2, 5.3, 7: danh mục component; tiêu đề viết hoa ở Danh sách; Done gạch
giữa), TRACEABILITY, CHANGE_LOGS, `version.json`.

## 8. Kiểm thử và phát hành

- React Testing Library: thanh trượt (chuột, bàn phím, Esc, giá trị lẻ); Số ngày ở mục lá và mục cha kèm Hoàn
  tác; cột trạng thái (viết hoa, đậm); gạch tên; thanh bên (giới hạn, bàn phím, nhớ độ rộng).
- Trình duyệt, database test local: 375, 768, 1024, 1366, 1920px; sáng và tối; kéo chuột thật; cuộn ngang.
- Làm thẳng trên `main`. Kiểm chứng đạt thì AI commit lên `main` **(AI chọn)**; chủ dự án push, Cloudflare tự
  phát hành. Không cần migrate.

## 9. Điều chỉnh khi làm (đo trên trình duyệt)

- Ngưỡng cuộn ngang là 940px (cảm ứng 1050px), không phải 900/1000: hẹp hơn thì cột Công việc không đủ chỗ.
  Màn hình 1280px và 1366px với thanh bên rộng nhất không cuộn ngang.
- Điện thoại giữ cắt tên bằng `…`, không xuống dòng: cột quá hẹp, xuống dòng thành mỗi dòng một chữ cái.
- Để tên đủ chỗ: nút + nổi trên mép ô khi dùng chuột; cờ Urgent của mục chỉ là icon dưới 1536px; khung bảng hẹp
  hơn 1000px thì ẩn nhãn cấp.

Chủ dự án đổi sau khi dùng (2026-12-01): tiêu đề cột **Chuyển trạng thái** thành **Chuyển**; tiêu đề bảng và
giá trị cột Trạng thái chữ 11px. Ô % bấm được có viền sẵn vì trước đó trông như chữ thường nên khó nhận ra.

## 10. Để người làm tự quyết

Tên hàm, cách chia file, độ rộng từng cột và giá trị CSS theo token trong UI-DESIGN.
