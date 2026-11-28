# Kết quả giai đoạn 0 — Đo CPU trên Cloudflare Workers

| | |
|---|---|
| Ngày | 2026-11-28 |
| Yêu cầu | REQ-20261128-11 |
| Trạng thái | Đã đo (lần 3): đường đọc **đạt** khi database đóng gói JSON |

## Lần đo 1: nối thẳng tới pooler transaction

- Worker thử triển khai thành công (khoảng 67 KB nén, thời gian khởi động 17 ms).
- Chạy `probe/measure.mjs`: **mọi lượt đọc và ghi trả 500**.
- Log của Worker: `TLS_HANDSHAKE_FAILED`, kết nối TLS tới cổng 6543 bị mất trước khi máy chủ trả lời.
- Số CPU của lần này không dùng được, vì không lượt nào chạy tới câu truy vấn.
- Bảng `probe_items` không bị đọc hay ghi.

## Nguyên nhân

Kiểm chứng thư của pooler bằng `openssl s_client -starttls postgres`:

```text
*.pooler.supabase.com  ← Supabase Intermediate 2021 CA  ← Supabase Root 2021 CA (tự ký)
Verify return code: 19 (self-signed certificate in certificate chain)
```

Chứng thư do CA riêng của Supabase cấp, không thuộc các CA công khai. Thông báo lỗi của thư viện và
các báo cáo của người dùng khác cho biết kết nối TLS trực tiếp của Workers chỉ tin CA công khai và
không nhận thêm CA riêng. Trên Node thì nối được, vì ứng dụng tự chọn cách kiểm chứng thư.

Nguồn tham khảo (báo cáo của người dùng, chưa phải tài liệu chính thức):
[porsager/postgres #1213](https://github.com/porsager/postgres/issues/1213). Cách cấu hình chứng thư
của Hyperdrive:
[tài liệu Cloudflare](https://developers.cloudflare.com/hyperdrive/configuration/tls-ssl-certificates-for-hyperdrive/).

## Lần đo 2: qua Hyperdrive (bộ đệm tắt)

`probe/measure.mjs`: 221 lượt, **không lượt nào lỗi**, không lượt nào bị cắt vì vượt CPU.

| Loại lượt | Số mẫu CPU | Trung vị | Phân vị 99 / lớn nhất | Số mẫu quá 10 ms |
|---|---|---|---|---|
| Đọc 318 dòng | 27 | 9 ms | 59 ms | 11 (41%) |
| Ghi một gói (50 và 200) | 27 | 6 ms | 18 ms | 1 (4%) |

Thời gian chờ phía máy gọi (không phải CPU): trung vị khoảng 200 đến 210 ms; lượt đầu 793 ms.

**Giới hạn của số đo:** `wrangler tail` chỉ giữ được 56 trong khoảng 232 lượt, nên mẫu ít và log không tách
được gói 50 với gói 200. Với 27 mẫu, phân vị 99 chính là giá trị lớn nhất. Giá trị 59 ms rơi vào lượt
đầu có trong log.

**Kết luận: Không đạt** mức đề ra (phân vị 99 không quá 10 ms ở cả hai địa chỉ). Đường đọc vượt thường
xuyên; đường ghi gần đạt. Chờ chủ dự án chọn hướng.

## Quyết định (2026-11-28)

Chủ dự án chọn **tải theo phạm vi** để giảm công việc mỗi lượt đọc. Giữ mã trong `probe/` để đo lại khi
cần; bảng thử `probe_items` được xóa bằng `probe/teardown.sql` (chủ dự án chạy).

## Lần đo 3: đọc theo Project và để database đóng gói JSON

`probe/measure-chunk.mjs`: 240 lượt giãn cách 400 ms, không lượt nào lỗi.

| Cách đọc | Mẫu CPU | Quá 10 ms | Lớn nhất | Phần lớn trong khoảng |
|---|---|---|---|---|
| 318 dòng, Worker đóng gói | 38 | 5 (13%) | 26 ms | 4 đến 8 ms |
| 318 dòng, database đóng gói | 41 | **0** | 8 ms | 3 đến 5 ms |
| 80 dòng, Worker đóng gói | 35 | **0** | 9 ms | 2 đến 6 ms |
| 80 dòng, database đóng gói | 35 | **0** | 7 ms | 2 đến 5 ms |

Thời gian chờ trung vị phía máy gọi: 154 đến 227 ms.

**Kết luận:** đường đọc **đạt** khi database đóng gói JSON, kể cả đọc toàn bộ 318 dòng một lượt, hoặc khi
chia 80 dòng. Giới hạn của số đo: mỗi cách khoảng 35 đến 41 mẫu; dữ liệu thử có mô tả rỗng, dữ liệu
thật sẽ lớn hơn. Đường ghi không đo lại (lần 2: trung vị 6 ms, 1 trên 27 mẫu quá 10 ms).

**Chủ dự án chọn (sau lần đo 3):** tải toàn bộ trong một lượt, database đóng gói JSON.
