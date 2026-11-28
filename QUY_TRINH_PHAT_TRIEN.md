# Quy trình phát triển MyPM (bắt buộc)

Mọi yêu cầu thay đổi MyPM (tính năng mới, sửa lỗi, đổi quy tắc, đổi cấu hình, đổi schema) phải đi
đủ 9 bước dưới đây, đúng thứ tự. Áp dụng cho mọi người và mọi agent làm việc trên repo.

```text
1. Rà soát → 2. Phân tích → 3. Cập nhật traceability → 4. Chỉnh sửa contract (nếu có)
→ 5. Code → 6. Unit test → 7. Test thông luồng → 8. Run local → 9. Đẩy GitHub
```

## Kết hợp với Superpowers

Khi thay đổi mã nguồn, 9 bước được thực hiện bằng skill Superpowers (quy tắc và ngoại lệ:
[AGENTS.md](AGENTS.md), mục Superpowers).

| Bước | Skill |
|---|---|
| 1, 2 | `brainstorming` (sửa lỗi: `systematic-debugging`) |
| 3, 4 | Cập nhật traceability và contract, sau đó `writing-plans` |
| 5, 6 | `executing-plans` + `test-driven-development`: **test trước, thấy fail, rồi viết code** |
| 7, 8 | `verification-before-completion`, `requesting-code-review` |
| 9 | `finishing-a-development-branch` |

Yêu cầu được ghi "bỏ qua superpowers" vẫn phải đi đủ 9 bước.

Quy tắc chung:

- Chưa xong bước trước thì không làm bước sau. Nếu bước sau phát hiện sai ở bước trước, quay lại
  bước đó và cập nhật kết quả (đặc biệt là traceability).
- Chỉ bỏ qua một bước khi ghi rõ `N/A – lý do` trong traceability.
- Mỗi bước để lại bằng chứng (file, lệnh đã chạy, kết quả). Không có bằng chứng coi như chưa làm.
- Agent phải dừng và hỏi chủ dự án khi: yêu cầu mơ hồ; thay đổi chạm dữ liệu thật (xóa, migrate,
  import lại); cần module hoặc thư viện mới; phạm vi thực tế khác yêu cầu ban đầu.
- Yêu cầu chỉ sửa tài liệu: bước 4 đến 8 ghi `N/A – chỉ sửa tài liệu`.
- File này quy định thứ tự làm việc; [AGENTS.md](AGENTS.md) quy định cách làm từng phần.

---

## Bước 1. Rà soát

Mục tiêu: biết hệ thống đang làm gì ở chỗ cần sửa, trước khi nghĩ cách sửa.

- Đọc [brd/BRD_myPM.md](brd/BRD_myPM.md) và các BRD chức năng liên quan trong `brd/`.
- Tìm mọi nơi liên quan, không chỉ một màn hình: `src/app`, `src/shared`, `src/modules`; từ giai đoạn 2 thêm API, migration, script và cấu hình triển khai.
- Xác định dữ liệu đi qua những chặng nào: nguồn → store → quy tắc nghiệp vụ → view.
- Đọc mục ngày gần nhất trong [CHANGE_LOGS.md](CHANGE_LOGS.md) và `git log` của file liên quan.

Kết quả: danh sách thành phần bị ảnh hưởng và hiện trạng từng thành phần.

## Bước 2. Phân tích

Mục tiêu: chốt cách sửa và phạm vi trước khi đụng vào code.

- Viết lại yêu cầu thành tiêu chí nghiệm thu đo được (Given/When/Then hoặc danh sách kiểm tra).
- Có hơn một cách làm thì so sánh theo độ đúng, độ đơn giản, khả năng rollback, ảnh hưởng dữ liệu
  cũ; chọn một và ghi lý do.
- Đánh giá tác động: dữ liệu đã lưu, phân quyền, hiệu năng, giao diện điện thoại.
- Đánh giá an toàn thông tin theo `CODING_STANDARD_AI.md` mục 6.12.
- Module hoặc tính năng mới: đánh giá mức hỗ trợ của Cloudflare gói Free (xem `AGENTS.md` mục 4).
- Có API hoặc đổi cấu hình triển khai: đánh giá giới hạn theo [CLOUD_FLARE.md](CLOUD_FLARE.md).
- Có giao diện: liệt kê component sẽ dùng trong bộ có sẵn. Thiếu component, hoặc cần tùy chọn mới
  làm đổi cách dùng, thì **thảo luận với chủ dự án trước** (`UI-DESIGN.md` mục 5).
- Ghi rõ những gì **không** làm trong lần này.
- Thiết kế được duyệt lưu tại `docs/superpowers/specs/` (bỏ qua Superpowers thì chỉ thay đổi lớn
  mới bắt buộc có spec).

Kết quả: tiêu chí nghiệm thu, phương án đã chọn, rủi ro. Chủ dự án xác nhận nếu phạm vi khác yêu cầu.

## Bước 3. Cập nhật traceability

- Thêm hoặc cập nhật dòng `REQ-yyyymmdd-nn` trong [TRACEABILITY.md](TRACEABILITY.md).
- Điền yêu cầu và mục BRD liên quan; tiêu chí nghiệm thu và phạm vi ghi ở phần chi tiết của file.
- Các cột contract, code, test, commit điền dần ở các bước sau.
- Yêu cầu làm BRD lỗi thời thì cập nhật BRD ngay ở bước này.

Kết quả: dòng traceability ở trạng thái `Đã phân tích`.

## Bước 4. Chỉnh sửa contract (nếu có)

Contract là mọi giao diện mà phần khác đang dựa vào.

| Loại contract | Vị trí |
|---|---|
| Kiểu dữ liệu nghiệp vụ | `domain/types.ts` của module |
| Thao tác dữ liệu mà giao diện được gọi | `store/data.ts` của module |
| URL và tham số | `url.ts` của module; liên kết cũ phải còn dùng được |
| Phần module cho bên ngoài dùng | `index.ts` của module |
| Định dạng dữ liệu đã lưu trong trình duyệt | Tên và `version` của store lưu trữ |
| API HTTP: request, response, mã lỗi, quyền (từ giai đoạn 2) | Thư mục API và type dùng chung |
| Schema DB (từ giai đoạn 2) | Migration và tài liệu schema |
| Định dạng file nhập, xuất (khi có) | BRD chức năng và code đọc ghi file |

- Sửa contract trước, phần cài đặt sau. Ưu tiên thay đổi tương thích ngược.
- Thay đổi không tương thích phải liệt kê bên bị ảnh hưởng và cách chuyển đổi. Đổi cấu trúc dữ liệu
  đã lưu thì tăng `version` và viết bước chuyển đổi.
- Migration chạy lại được an toàn và có file rollback `.down.sql`.
- Không đổi contract thì ghi `N/A – không đổi contract`.

## Bước 5. Code

- Tuân theo [CODING_STANDARD_AI.md](CODING_STANDARD_AI.md), [AGENTS.md](AGENTS.md) và
  [UI-DESIGN.md](UI-DESIGN.md) (khi sửa giao diện).
- Chỉ sửa trong phạm vi đã chốt ở bước 2. Muốn refactor ngoài phạm vi thì tách yêu cầu riêng.
- Không đưa secret hay dữ liệu thật vào repo.
- Dùng component và đối tượng có sẵn; không dựng thô lại trong từng màn hình.
- Bỏ một chức năng thì xóa luôn code, cấu hình và tài liệu nhắc tới nó.
- Lint không lỗi (khi dự án đã cấu hình lint; chưa có thì ghi `N/A`).

Kết quả: danh sách file đã sửa, ghi vào cột Code.

## Bước 6. Unit test

Làm xen kẽ với bước 5 theo TDD, không để dồn sau khi code xong.

- Quy tắc nghiệp vụ test bằng Vitest; hành vi component và màn hình test bằng React Testing Library.
- Mỗi tiêu chí nghiệm thu về quy tắc nghiệp vụ có ít nhất một test. Sửa lỗi thì có test tái hiện lỗi
  (fail trước khi sửa, pass sau khi sửa). Phần chỉ kiểm được bằng mắt
  hoặc kéo thả thật thì kiểm ở bước 7.
- Test đặt cạnh code: `*.test.ts`, `*.test.tsx`.
- Chạy toàn bộ: `npm test`. Không tắt, skip hay nới test cũ cho qua; test cũ sai theo yêu cầu mới thì
  sửa và ghi lý do.

Kết quả: `npm test` pass, ghi tên test vào cột Unit test.

## Bước 7. Test thông luồng

Chạy `npm run dev` và đi hết luồng đã xác định ở bước 1.

- Kiểm tra trên khổ máy tính và điện thoại (375px), chế độ sáng và tối.
- Thao tác chuột và cảm ứng bị ảnh hưởng; các view dùng chung dữ liệu.
- Trường hợp biên: không có dữ liệu, dữ liệu lỗi, dữ liệu đã lưu từ phiên bản trước.
- Khi có phân quyền: kiểm tra theo từng vai trò bị ảnh hưởng.
- Từ giai đoạn 2: nêu rõ đang trỏ vào database nào. Thao tác ghi lên database có dữ liệu thật phải
  được chủ dự án đồng ý trước.
- Ghi kịch bản đã chạy và kết quả; nói rõ phần chưa kiểm được (ví dụ chưa thử trên thiết bị thật).

Kết quả: ghi vào cột Test thông luồng.

## Bước 8. Run local

Mục tiêu: bản build production chạy được, không chỉ chế độ dev.

- `npm run build` thành công, không lỗi type.
- Ứng dụng có thay đổi: `npm run version:stamp` (`AGENTS.md` mục 9) rồi build lại.
- `npm run preview`, đi nhanh lại các màn hình đã sửa; kiểm số build ở đáy ứng dụng khớp
  `version.json`.
- Thêm mục vào [CHANGE_LOGS.md](CHANGE_LOGS.md).

Kết quả: build pass, smoke test pass.

## Bước 9. Đẩy GitHub

- `git status` không còn file ngoài yêu cầu. Kiểm tra diff không có `.env*`, dữ liệu thật, secret
  hay nội dung của tổ chức khác (repo công khai).
- Commit dạng `type(scope): mô tả`, nhắc mã `REQ-...`.
- Agent phải hỏi chủ dự án trước khi commit và push.
- Khi đã có production: sau khi deploy, mở địa chỉ production và kiểm tra lại tiêu chí nghiệm thu.

Kết quả: điền commit và trạng thái `Đã commit` / `Đã push` / `Đã deploy`.

---

## Checklist trước khi báo "xong"

- [ ] Dòng traceability đầy đủ, mọi cột đã điền hoặc ghi `N/A – lý do`.
- [ ] Contract và BRD khớp với code.
- [ ] `npm test` và `npm run build` pass; lint pass nếu đã cấu hình.
- [ ] Đã chạy test thông luồng và ghi kết quả.
- [ ] Migration (nếu có) có `.down.sql` và đã chạy thử cả hai chiều.
- [ ] `CHANGE_LOGS.md` đã cập nhật.
- [ ] `version.json` đã cập nhật nếu ứng dụng thay đổi.
- [ ] Component mới (nếu có) đã được đồng ý và ghi vào danh mục.
- [ ] Đã commit, push nếu chủ dự án yêu cầu.
