# Thiết kế: ngày không bắt buộc, Rank, lọc 3 chế độ, sort Danh sách, Tokyo Night sáng hơn

Ngày 2026-12-12. REQ-20261212-07 đến -11. Chủ dự án đã duyệt.

## REQ-07 Tokyo Night sáng hơn
Nền chuyển sang tông "storm" (trang `#24283b`) để không lẫn với theme Tối. Vẫn đạt tương phản 4,5:1.

## REQ-08 Ngày không bắt buộc
- `Item.start`, `Item.end` là tùy chọn. Database bỏ `NOT NULL` (migration mới). API nhận thiếu hoặc `null`.
- Mục mới để trống cả hai ngày (bảng Thêm mục, nút +, tạo hàng loạt). Không lấy theo cha.
- Mục cha: bắt đầu = sớm nhất trong các ngày bắt đầu của con, kết thúc = muộn nhất trong các ngày kết thúc;
  nếu ngược nhau thì lấy sớm nhất và muộn nhất trong mọi ngày đang có. Con không ngày thì bỏ qua.
- Số ngày hiện "—" khi thiếu một trong hai. % mục cha: mục thiếu ngày tính trọng số 1 ngày.
- Lịch chỉ hiện công việc lặp lại nên không đổi.
- Gantt: thiếu cả hai thì có dòng, không có thanh; thiếu một thì huy hiệu tròn tại ngày đang có. Chỉ mục không có
  con tạo được ngày: bấm dòng trống tạo **ngày kết thúc**; kéo huy hiệu về phía còn thiếu tạo ngày còn thiếu, kéo
  phía kia dời ngày đang có. Chỉ bằng chuột, như kéo thanh.

## REQ-09 Nút lọc 3 chế độ
Bấm lần 1: chọn "có"; lần 2: loại trừ; lần 3: bỏ. Cả Urgent. Các trạng thái "có" gộp HOẶC; AND với Urgent và các
loại trừ. Áp dụng ở Danh sách, Gantt, Mindmap.

## REQ-10 Rank
- Rank là `sort_order` sẵn có (tạo trước ở trên). Đọc theo `sort_order, uid`.
- Kéo thả ở Danh sách, Gantt, Mindmap gửi trường `rank` trong `patch` của các mục cùng cha đổi chỗ (trình duyệt chia
  lại chính các giá trị `sort_order` đang có của nhóm, API kiểm quyền từng mục). Viewer không kéo được.
- Bỏ: thứ tự mặc định theo ngày, thứ tự lưu trên trình duyệt, nút **Đặt lại thứ tự**.
- Lịch không đổi.

## REQ-11 Sort ở Danh sách
Bấm tiêu đề Công việc, Trạng thái, Bắt đầu, Kết thúc, Số ngày, %: tăng → giảm → bỏ. Sort trong từng nhóm cùng cha;
ô trống luôn cuối; lưu trên trình duyệt; không đổi Rank; đang sort thì ẩn tay kéo.

## Phát hành
Cần migrate Supabase (chủ dự án chạy) trước khi push.
