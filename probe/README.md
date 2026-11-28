# Worker thử đo CPU

Mã đo, không thuộc ứng dụng. Chỉ chạm bảng `probe_items`. Kết quả các lần đo:
[docs/superpowers/specs/2026-11-28-ket-qua-do-cpu.md](../docs/superpowers/specs/2026-11-28-ket-qua-do-cpu.md).

## Đo lại

Chạy từ gốc repo.

1. Chạy `setup.sql` trong SQL Editor của Supabase (kết quả `so_dong = 318`).
2. Nếu mất `probe/.dev.vars` (file không commit): tạo lại một dòng `PROBE_TOKEN=<chuỗi ngẫu nhiên>` và
   nạp cùng giá trị bằng `npx wrangler secret put PROBE_TOKEN -c probe/wrangler.jsonc`.
3. `npx wrangler deploy -c probe/wrangler.jsonc`
4. `node probe/measure.mjs https://<địa-chỉ-worker>` (đọc toàn bộ và ghi), hoặc
   `node probe/measure-chunk.mjs https://<địa-chỉ-worker>` (đọc theo Project, so với đóng gói JSON tại
   database)
5. Xem CPU Time ở trang Metrics của Worker, hoặc `npx wrangler tail mypm-probe --format json`
   (log chỉ giữ được một phần số lượt khi gọi dồn).
6. Xong thì chạy `teardown.sql`.

Nối database qua cấu hình Hyperdrive khai trong `wrangler.jsonc`, bộ đệm tắt.
