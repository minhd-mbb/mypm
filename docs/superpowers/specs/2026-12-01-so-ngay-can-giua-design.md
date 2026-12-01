# Thiết kế ngắn: thanh trượt Số ngày, căn giữa cột ở Danh sách, Mindmap tự căn node mới

Ngày 2026-12-01. Trạng thái: **đã duyệt** (chủ dự án nêu yêu cầu và chọn cách hiện thanh trượt). Yêu cầu:
REQ-20261201-04. Chữ **(AI chọn)** đánh dấu điểm AI tự quyết.

## Mục đích

Chọn số ngày nhanh bằng chuột, bảng Danh sách gọn và dễ nhìn hơn, thấy ngay node vừa tạo trên Mindmap.

## Phương án

| Phương án hiện thanh trượt | Đánh đổi | Chọn |
|---|---|---|
| **Nổi dưới ô khi bấm vào ô** | Phải bấm mới thấy | Chủ dự án |
| Luôn hiện trong ô | Cột rộng thêm khoảng 80px, dễ kéo nhầm | |

## Yêu cầu

- **Số ngày (Danh sách):** bấm vào ô thì thanh trượt 0–30 hiện ngay dưới, con trỏ vẫn ở ô để gõ. Kéo chỉ đổi số
  trong ô, thả chuột hoặc Enter thì lưu và đóng; kéo về 0 thành 1 vì ít nhất 1 ngày. Gõ số tuỳ ý 1–3650 như cũ;
  trên 30 thì núm ở mức tối đa. Esc hoặc bấm ra ngoài khi đang chỉnh thanh trượt thì bỏ **(AI chọn)**. Ô bỏ nút
  tăng giảm của trình duyệt để chữ nằm giữa **(AI chọn)**. Bảng chi tiết không đổi. Component riêng của module
  Dự án (`DaysInput`) vì mới dùng một nơi.
- **Cột Bắt đầu, Kết thúc:** rộng vừa đủ ngày `dd/MM/yyyy` và icon lịch.
- **Căn giữa:** nội dung cột Chuyển, Bắt đầu, Kết thúc, Số ngày.
- **Cột Chuyển:** chữ đang trỏ vào có nền màu đậm của trạng thái, chữ màu nền để tương phản **(AI chọn** màu**)**.
  Chữ bị khoá và trạng thái hiện tại không đổi khi trỏ.
- **Mindmap:** tạo node bằng + xong thì đưa node mới vào giữa khung, như **Căn node**. Node bị bộ lọc ẩn thì không
  dời khung.

## Không làm, dữ liệu, phát hành

Không đổi quy tắc ngày, database, API; không thêm thư viện; không cần migrate. Test trước, kiểm trên trình duyệt
với database test local, commit lên `main` khi đạt **(AI chọn)**; chủ dự án push.

## Kết quả đo trên trình duyệt

- Cột ngày rộng 140px (trước 152px): ô cần khoảng 131px, rộng 136px. Ở 1280px không cuộn ngang, cột Công việc
  rộng 197px.
- Node mới nằm đúng tâm khung. Lần canh khung đầu của React Flow chỉ chạy khi trang đã vẽ; bấm trước lúc đó thì
  khung hiện toàn cây.
