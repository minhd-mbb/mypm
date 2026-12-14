# Chính sách ghi dữ liệu

Quy tắc **đang áp dụng** khi MyPM lưu dữ liệu dự án vào database, và chỗ cần đổi khi nâng cấp (ví dụ lên
gói trả phí). Lý do và phương án đã cân nhắc:
[thiết kế](superpowers/specs/2026-11-28-database-api-design.md), mục 7.

## 1. Đường đi của một thay đổi

```text
Thao tác → store/data.ts (màn hình đổi ngay)
        → sync/diff.ts (so trước và sau, ra danh sách thay đổi)
        → sync/queue.ts (gộp, chọn lúc gửi) → POST /api/changes
        → server/write/schema.ts (kiểm đầu vào) → apply.ts (một transaction) → policy.ts (ghi)
```

Có bốn loại thay đổi: `patch` (đổi trường của một mục), `move` (chuyển mục sang cha khác), `delete` (xóa
mục cùng cấp dưới) và `create` (thêm nhanh trên Mindmap). Tạo mục từ bảng thêm đi riêng bằng `POST /api/items`
(một mục, gồm Space) và `POST /api/items/batch` (tối đa 50 mục trong một transaction).

Free mindmap không dùng hàng đợi này, xem mục 8.

## 2. Lúc gửi

| Thay đổi | Lúc gửi |
|---|---|
| Trạng thái, %, Urgent, ngày, kéo thả, chuyển cha | Sau 5 giây không thao tác thêm; tối đa 30 giây kể từ thay đổi cũ nhất |
| Tên, Assignee, mô tả | Khi bấm **Save**; gửi ngay, kèm mọi thay đổi đang chờ |
| Trên Mindmap: thêm node, sửa tên trên node, kéo thả | Sau 15 giây không thao tác thêm; tối đa 60 giây. Mở bảng chi tiết hoặc rời view thì gửi ngay |

- Phân loại theo trường được đổi, không theo nơi sửa.
- Việc lặp lại và dấu đã làm (`/api/recurring`) cũng gọi API trực tiếp như check-in: màn hình chỉ đổi khi database đã nhận; lỗi thì báo trong panel và giữ chữ đã gõ; tạo việc dùng mã do giao diện tạo nên gửi lại không tạo trùng.
- Việc lặp lại gán vào Space, Project: API chỉ nhận mục trong phạm vi khi tạo hoặc đổi mục gán; xóa mục thì database xóa theo việc và dấu của mọi người.
- Check-in (`POST /api/checkins`, `DELETE /api/checkins/<id>`) không đi qua hàng đợi: gọi API ngay, màn hình chỉ đổi khi database đã nhận; lỗi thì báo ở popup hoặc panel và giữ chữ đã gõ. Không có thay đổi chờ lưu nên tắt trang không mất gì ngoài lần đang gửi.
- Báo cáo check-in (`GET /api/checkins/range`) chỉ đọc, không ghi gì.
- Rủi ro đã biết, chấp nhận (chủ dự án chốt 2026-12-02): check-in chưa có khóa chống gửi lặp. Nếu server đã ghi nhưng
  mất phản hồi rồi người dùng bấm lại thì có hai lần check-in; xóa được từng dòng trong lịch sử.
- Tạo mục từ bảng thêm: gửi hết phần đang chờ rồi mới tạo; màn hình chỉ thêm mục khi database đã nhận.
- Thêm nhanh trên Mindmap: màn hình thêm ngay; `create` mang mã do giao diện tạo nên gửi lại không tạo trùng. Xóa node chưa gửi thì bỏ luôn `create` của nó.
- Tạo bị lỗi hoặc mất phản hồi: tải lại dữ liệu; thấy đủ mục thì coi như thành công. Gửi lại cùng nội dung dùng
  đúng mã cũ nên database không tạo trùng.
- Xóa sau xác nhận: gửi ngay. Xóa Subtask: giữ 10 giây để hoàn tác, rồi gửi ngay; gửi sớm hơn khi đóng
  thông báo, có thao tác khác, rời module, ẩn hoặc đóng trang.
- Xóa mục đã bị xóa (tab khác) coi như thành công.
- Ô ngày gõ tay và ô Số ngày chỉ nhận giá trị khi Enter hoặc rời ô, nên thời gian chờ tính từ lúc đó.
- % của mục cha tính khi đọc; chỉ ghi vào mục đó khi nó mất con cuối cùng (giữ số đã tính, không còn gì để tính thì 0).
- Đổi % hoặc trạng thái gửi cả hai trường nếu cùng đổi.
- Co giãn ngày mục cha gửi mọi mục cấp dưới bị đổi trong cùng một gói.
- Các thay đổi cùng trường của một mục được gộp, chỉ gửi giá trị cuối.
- Mỗi lúc chỉ một gói đang gửi. Chuyển cha đứng đầu gói.
- Chuyển tab, ẩn hoặc đóng trang: gửi ngay phần đang chờ. Còn nội dung chưa lưu mà đóng trang thì trình
  duyệt cảnh báo.
- Đóng bảng chi tiết khi có chữ chưa Save: hộp thoại **Lưu**, **Bỏ**, **Ở lại**. Đóng bằng nút Back của
  trình duyệt thì chữ vẫn được giữ trong phiên, mở lại mục là thấy.

Thanh trạng thái bên phải: `Saved`, `N thay đổi chờ lưu (còn X giây)`, `Đang lưu…`,
`N thay đổi chờ đăng nhập`, `Chưa lưu được`. Cạnh số phiên bản là `DB: local` hoặc `DB: supabase`.

## 3. Khi lỗi

**Hết phiên đăng nhập (401)** không phải lỗi bỏ dữ liệu: hàng đợi tạm dừng, giữ gói đang gửi và thay đổi mới
(cùng trường thì giá trị mới thắng), màn hình và chữ đang gõ giữ nguyên, trang chuyển sang đăng nhập, thanh
trạng thái ghi `N thay đổi chờ đăng nhập`. Đăng nhập lại thì gửi tiếp. Đóng, tải lại trang lúc này sẽ được cảnh
báo. Tạo mục đang dở thì báo lỗi và giữ bản nháp. Đăng xuất chủ động chỉ thực hiện sau khi đã gửi hết; trong lúc đó một hộp thoại chặn thao tác để không có thay đổi mới.

Các lỗi khác:

- Không tự gửi lại, trừ một trường hợp: gói có `create` mà không tới được API thì giữ nguyên, gửi lại khi có mạng, khi có thay đổi mới hoặc khi bấm lưu.
- Gói lỗi: bỏ cả thay đổi đang chờ phía sau (có thể dựa trên gói lỗi), đưa màn hình về dữ liệu đã được
  xác nhận gần nhất rồi tải lại từ database.
- Lưu tên, Assignee, mô tả lỗi: chữ đã gõ được giữ, bảng chi tiết báo lỗi và có nút **Thử lại**.
- API ghi cả gói trong **một transaction**: một thay đổi sai thì không gì được ghi. Trái quy tắc trả mã
  409, đầu vào sai trả 400.

**Quyền** ([thiết kế](superpowers/specs/2026-12-05-quan-ly-user-phan-quyen-design.md)): `POST /api/changes`,
`/api/items`, `/api/items/batch`, `/api/checkins`, `/api/recurring` kiểm quyền trên từng mục trong cùng transaction
ghi; một thay đổi không được phép thì cả gói không được ghi (409). Không có quyền và không tồn tại trả cùng một lỗi.
Giao diện chỉ ẩn, khóa thao tác; server là chốt chặn. Một người khác đăng nhập trên cùng trang thì thay đổi chưa gửi
của người trước bị bỏ và trang tải lại.

## 4. Xung đột

**Ai lưu sau thì thắng**, theo từng trường được gửi; không so phiên bản, không báo. Ví dụ hai tab cùng
đổi tên một mục: tên của tab lưu sau còn lại; tab kia thấy khi tải lại.

Ứng dụng tải lại dữ liệu khi mở, khi quay lại tab mà không còn thay đổi chờ, và sau khi lưu lỗi.

Ngày gửi `null` nghĩa là xóa ngày. **Rank** (đổi thứ tự) gửi như một trường `rank` trong `patch` của từng mục cùng
cha: trình duyệt chia lại chính các giá trị `sort_order` đang có của nhóm, nên không đụng mục khác.

Riêng số thứ tự trong key khi chuyển cha: API khóa dòng cha nên hai lượt chuyển cùng lúc không nhận
trùng số.

## 5. Hằng số

| Hằng số | Giá trị | Nơi khai báo |
|---|---|---|
| `SAVE_IDLE_MS` | 5.000 ms | `src/modules/projects/sync/policy.ts` |
| `SAVE_MAX_MS` | 30.000 ms | như trên |
| `REQUEST_TIMEOUT_MS` | 15.000 ms | như trên |
| `KEEPALIVE_MAX_BYTES` | 60.000 byte (lớn hơn thì trình duyệt có thể không gửi tiếp khi đóng trang) | như trên |
| `MAX_CHANGES` | 500 thay đổi mỗi gói | `src/modules/projects/domain/changes.ts` |
| `MAX_NAME_LENGTH` | 200 ký tự | như trên |
| `MAX_ASSIGNEE_LENGTH` | 100 ký tự | như trên |
| `MAX_NOTE_LENGTH` | 500 ký tự (ghi chú check-in) | `src/modules/projects/domain/checkin.ts` |
| `HISTORY_LIMIT` | 200 dòng lịch sử check-in mỗi mục | như trên |
| `MAX_DESCRIPTION_LENGTH` | 10.000 ký tự | như trên |
| `MAX_BODY_BYTES` | 2.000.000 byte | `server/app.ts` |

## 6. Giới hạn đã biết

- Thay đổi đang chờ không được lưu xuống máy: trình duyệt tắt đột ngột hoặc mất mạng lúc đóng trang thì
  mất tối đa 30 giây thao tác.
- Không có mạng thì không mở được ứng dụng (màn hình lỗi kèm nút thử lại).
- Đang tải lại dữ liệu mà một lượt Save hoàn tất trước khi tải xong, màn hình có thể hiện bản cũ tới lần
  tải sau. Database vẫn đúng.

## 7. Khi nâng cấp

| Muốn | Đổi ở đâu |
|---|---|
| Lưu nhanh hơn, ghi thường xuyên hơn | Hằng số trong `sync/policy.ts`; đo lại số request mỗi ngày |
| Phát hiện xung đột | Cột phiên bản cho `items`; gửi phiên bản kèm thay đổi; so trong `server/write/policy.ts`, trả 409; giao diện xử lý 409 trong `store/data.ts` |
| Tự gửi lại khi lỗi, làm việc ngoại tuyến | `sync/queue.ts`; lưu hàng đợi xuống máy; cần quy tắc xung đột trước |
| Đồng bộ nhiều thiết bị ngay lập tức | Chưa thiết kế; cân nhắc giới hạn Cloudflare trước |

## 8. Free mindmap

- Mỗi bản vẽ là một dòng của bảng `mindmaps`; mỗi lượt lưu gửi **cả bản** (`PUT /api/mindmaps/<id>`, tối đa 600.000 byte).
- Lúc gửi: sau 15 giây không sửa, tối đa 60 giây (`MAP_IDLE_MS`, `MAP_MAX_MS` trong `modules/mindmaps/store/maps.ts`);
  gửi ngay khi đổi bản vẽ, ẩn hoặc đóng trang, đăng xuất, có mạng lại. Đóng trang chỉ gửi kèm được khi bản vẽ dưới 60.000 byte; lớn hơn thì trình duyệt cảnh báo.
- Tạo và xóa bản vẽ gọi API ngay.
- Xung đột: khác với dữ liệu dự án, có so `version`. Version cũ thì trả 409, không ghi đè; người dùng bấm **Tải lại**.
- Lưu lỗi: giữ nguyên trên màn hình, gửi lại ở lần sửa sau, khi có mạng hoặc khi đăng nhập lại. Không lưu xuống máy.

