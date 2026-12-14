# Free mindmap và tạo node tức thì — thiết kế

Ngày: 2026-12-14. Trạng thái: chủ dự án đã duyệt ngày 2026-12-14.

## 1. Mục đích

- Người dùng có chỗ phác ý tưởng, ghi chép bằng mindmap, không phụ thuộc Space, Project hay công việc.
- Tạo node trên Mindmap không phải chờ database. Hiện nay bấm **+** phải gửi hết phần đang chờ, gọi
  `POST /api/items`, rồi mới vẽ node.

**Không làm:** chia sẻ bản vẽ, nhiều người cùng sửa, làm việc ngoại tuyến, chuyển node tự do thành công việc,
xuất hay nhập file, phím tắt tạo node, thư viện mới.

**Coi là thất bại nếu:** view Mindmap công việc mất thao tác đang có; người dùng mất node đã gõ mà không được báo;
người khác đọc được bản vẽ của mình.

## 2. Phương án đã cân nhắc

| Việc | Phương án | Chọn |
|---|---|---|
| Lưu Free mindmap | (1) Mỗi bản vẽ một bản ghi chứa mọi node; (2) mỗi node một bản ghi | **(1)**, chủ dự án chọn: ít mã, đủ cho vài trăm node. Đổi lại: giới hạn kích thước, hai tab thì bên lưu sau bị từ chối |
| Thông tin của node | (A) tên, ghi chú, màu; (B) thêm trạng thái, ngày, Urgent; (C) chỉ tên | **(A)**, chủ dự án chọn |
| Tạo node tức thì ở Mindmap công việc | (a) Đưa việc tạo vào hàng đợi lưu sẵn có; (b) gọi `POST /api/items` ngay ở nền | **(a)**: đúng yêu cầu lưu sau 15 giây, tạo và sửa gửi chung một lần |
| Giao diện | Tách khung vẽ dùng chung; hoặc chép thành bản thứ hai | **Dùng chung** (AGENTS mục 2), rủi ro hỏng view cũ được chặn bằng test hiện có |

## 3. Phần dùng chung: khung vẽ

Tách từ `MindmapView.tsx` sang `src/shared/mindmap/`: bố cục cây trái sang phải, chuyển động, đóng mở nhánh, kéo
thả đổi cha và thứ tự, tìm node, căn node, toàn màn hình, Controls. Khung không biết gì về công việc: module đưa
vào cây (mã, cha, thứ tự con), nội dung card, luật "được kéo, được thả" và các hàm xử lý. Test Mindmap hiện có
phải qua mà không sửa kỳ vọng, trừ các chỗ đổi hành vi ở mục 4.

## 4. Mindmap công việc: tạo trước, lưu sau

**Người dùng thấy**

- Bấm **+**: node hiện ngay, giữ nguyên tên mặc định hiện nay ("Task mới"…) và **mở sẵn ô sửa tên**, chọn hết
  chữ để gõ đè.
- Thêm Project dưới Space vẫn mở bảng nhập key như cũ.
- Tạo, đổi tên, kéo thả trên Mindmap được lưu sau **15 giây** không có thay đổi mới, chậm nhất 60 giây.
- Lưu ngay khi: mở bảng chi tiết, rời view Mindmap, ẩn hoặc đóng trang, đăng xuất, bấm **Save**.
- Mã số (ví dụ `ABC-12`) có sau khi lưu.

**Cách làm**

- Thêm loại thay đổi `create` vào `domain/changes.ts`: mã mục, cha, tên, `rank`. Mã do giao diện sinh
  (`newId`). Cấp, số (`no`) và `uid` vẫn do API quyết định.
- `rank` lấy của giao diện (lớn hơn mọi mục cùng cha) để đổi thứ tự trước khi lưu không sai.
- Một gói gửi theo thứ tự: `create` (cha trước con), `move`, rồi phần còn lại. API xử lý trong cùng một
  transaction, kiểm quyền và luật Dependency như `POST /api/items`. Phản hồi trả thêm `uid`, `no` của mục mới.
- Xóa một mục chưa gửi: bỏ luôn khỏi hàng đợi, không gọi API.
- Check-in, Today, việc lặp lại gọi API trực tiếp theo mã mục; vì mở bảng chi tiết và rời view đều lưu ngay nên
  các mục này đã có trong database khi được gọi.
- Đường tạo mục qua bảng nhập, tạo hàng loạt và các view khác giữ nguyên (lưu sau 5 giây, tối đa 30 giây). Hàng
  đợi có nhiều loại thời gian chờ cùng lúc thì theo hạn **sớm hơn**.

**Khi lỗi**

- API từ chối (409): như hiện nay — bỏ gói, trở về dữ liệu đã xác nhận, báo float message kèm lý do. Node vừa tạo
  biến mất.
- Mất mạng, hết giờ chờ, lỗi máy chủ, **khi gói có `create`**: giữ thay đổi, thanh trạng thái ghi
  `Chưa lưu được`, gửi lại ở lần thay đổi kế tiếp hoặc khi có mạng lại. Đây là khác biệt so với chính sách
  "không tự gửi lại" hiện tại, để không mất node đã gõ. API coi `create` có mã đã tồn tại
  dưới đúng cha đó (người gửi có quyền thêm ở cha) là đã tạo, chỉ ghi lại tên và `rank` theo bản gửi, nên gửi lại
  an toàn.

## 5. Free mindmap

### 5.1. Màn hình

```text
┌────┬──────────────────┬────────────────────────────────────────────┐
│ ▣  │ Free mindmap   + │ Kế hoạch du lịch                        ☾  │
│ ▣◀ │ Kế hoạch du lịch │ [Mở đến 1 2 3 Tất cả] [Tìm node] [⌖] [⛶]  │
│ ▣  │ Ý tưởng blog     │                        ┌ Vé máy bay      │
│ ▣  │ Sách cần đọc     │      Kế hoạch du lịch ─┼ Khách sạn       │
│    │                  │                        └ Lịch trình      │
└────┴──────────────────┴────────────────────────────────────────────┘
```

- Module mới `mindmaps`, nút **Free mindmap** ở thanh bên trái, ngay dưới Dự án. URL `/mindmaps` và
  `/mindmaps/<id>`.
- Cột thư mục: danh sách bản vẽ của mình, mới sửa ở trên; thêm, đổi tên, xóa. Xóa bản vẽ phải xác nhận và không
  hoàn tác được. Chưa có bản vẽ thì hiện trạng thái trống với nút tạo. Điện thoại: danh sách nằm trong menu.
- Tên bản vẽ chính là chữ trên node gốc; node gốc không xóa, không kéo được.

### 5.2. Thao tác trên node

- **+**: thêm node con, hiện ngay, mở sẵn ô sửa tên (tên mặc định "Ý mới").
- Bấm chữ để đổi tên; bấm chỗ khác để đóng mở nhánh; không giới hạn số cấp.
- Nút bút mở bảng bên phải: **Tên**, **Ghi chú**, **Màu**, **Xóa**. Không có nút Save, tự lưu.
- **Màu:** không màu và 6 màu cố định, đổi theo theme. Cần một component mới — hàng chấm tròn chọn màu.
- Card hiện tên, và một icon nhỏ khi có ghi chú.
- Xóa node xóa cả nhánh, có thanh **Hoàn tác**.
- Kéo node thả lên node khác để đổi cha (không thả vào chính nhánh của nó); thả giữa các node cùng cha để đổi
  thứ tự. **Mở đến** theo cấp 1, 2, 3, Tất cả. Trạng thái đóng mở nhớ trên trình duyệt.

### 5.3. Dữ liệu

Bảng mới `mindmaps` (migration mới, thu hồi quyền `anon`, `authenticated` như các bảng trước):

| Cột | Nội dung |
|---|---|
| `id` | mã chuỗi do giao diện sinh, khóa chính |
| `user_id` | chủ bản vẽ, xóa user thì xóa theo |
| `name` | tối đa 200 ký tự |
| `nodes` | `jsonb`: mảng `{ id, parentId, name, note?, color? }`; thứ tự trong mảng là thứ tự anh em; `parentId: null` là con của gốc |
| `version` | số nguyên, tăng mỗi lần lưu |
| `created_at`, `updated_at` | |

Giới hạn: 500 node mỗi bản vẽ, ghi chú 500 ký tự, 100 bản vẽ mỗi người, thân request 600 KB.

### 5.4. API (`server/mindmaps/`)

| Gọi | Việc |
|---|---|
| `GET /api/mindmaps` | Danh sách: id, tên, ngày sửa (không kèm node) |
| `GET /api/mindmaps/:id` | Một bản vẽ |
| `POST /api/mindmaps` | Tạo |
| `PUT /api/mindmaps/:id` | Ghi tên và node, kèm `version` |
| `DELETE /api/mindmaps/:id` | Xóa |

- Mọi câu lệnh lọc theo người đăng nhập, **kể cả Superadmin**. Bản vẽ của người khác trả như không tồn tại.
- API kiểm đầu vào: đủ giới hạn trên, mã node không trùng, cha có thật, không vòng, màu trong danh sách.
- `version` cũ: trả 409. Riêng khi nội dung gửi lên trùng nội dung đang lưu thì coi như đã lưu (mất phản hồi rồi
  gửi lại).

### 5.5. Lưu

- Tạo, xóa bản vẽ: gọi ngay.
- Mọi sửa trong bản vẽ: sau **15 giây** không sửa thêm, chậm nhất 60 giây; lưu ngay khi đổi bản vẽ, rời module,
  ẩn hoặc đóng trang, đăng xuất.
- Thanh trạng thái dùng cùng kiểu chữ với module Dự án (`Saved`, chờ lưu, `Đang lưu…`, `Chưa lưu được`).
- Lỗi mạng hoặc hết phiên: giữ thay đổi, gửi lại sau. 409 do `version`: báo "Bản vẽ đã được sửa ở nơi khác", nút
  **Tải lại**; phần chưa lưu của tab này bị bỏ.

## 6. Cloudflare gói Free

- **Request:** một lần lưu là một request, thưa hơn hiện nay.
- **CPU (10 ms):** rủi ro nằm ở `PUT` bản vẽ lớn (đọc và kiểm JSON). Phải đo với bản vẽ 500 node đầy ghi chú;
  vượt thì giảm giới hạn và báo chủ dự án. Gói `create` của Mindmap công việc dùng vài câu lệnh mỗi mục, chờ
  database không tính CPU.
- **Kết nối, subrequest:** một kết nối Hyperdrive mỗi request, không gọi ra ngoài.
- **Bộ nhớ:** thân request tối đa 600 KB, không đáng kể.

## 7. Giới hạn chấp nhận

- Trình duyệt tắt đột ngột hoặc mất mạng lúc đóng trang: mất tối đa 60 giây thao tác.
- Bản vẽ lớn hơn khoảng 60 KB không gửi tiếp được khi tab đang đóng; trình duyệt sẽ cảnh báo chưa lưu.
- Bản vẽ không nằm trong bộ lọc, khóa phạm vi, báo cáo hay phân quyền của module Dự án.

## 8. Thứ tự làm và kiểm chứng

1. Tách khung vẽ (không đổi hành vi).
2. Mindmap công việc tạo trước, lưu sau (không cần migration, phát hành riêng được).
3. Free mindmap: bảng, API, module.

Mỗi bước viết test trước (domain, hàng đợi, API với database `_test`, màn hình), chạy `npm test`, `test:db`,
`build`, thử trên trình duyệt. Cập nhật BRD, TRACEABILITY (`REQ-20261214-nn`), DATA_WRITE_POLICY, COMPONENTS,
CHANGE_LOGS, version stamp. Bước 3 cần chủ dự án migrate Supabase trước khi push.

## 9. Để người làm tự quyết

Tên hàm và file, sáu màu cụ thể (theo token của UI-DESIGN), icon Phosphor của module, cách ghép nhiều hàng đợi
vào thanh trạng thái và chốt đăng xuất.

## Kết quả đo khi làm (2026-12-14)

Bản vẽ 500 node, ghi chú 500 ký tự: thân `PUT` 434.019 byte; phần JSON parse, kiểm và stringify tốn khoảng 2 ms CPU mỗi
lượt (Node trên máy phát triển, chưa đo trên Workers). Giữ nguyên các giới hạn.

