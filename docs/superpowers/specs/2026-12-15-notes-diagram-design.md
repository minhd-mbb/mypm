# Thiết kế: Biểu đồ trong nội dung note

Ngày 2026-12-15. Trạng thái: **đã duyệt** (2026-12-15), chưa build.

Ký hiệu: mục không ghi gì là yêu cầu của chủ dự án; mục ghi **(đề xuất)** do AI bổ sung, chủ dự án bỏ hoặc sửa được.

## 1. Mục đích

Vẽ sơ đồ (luồng xử lý, quan hệ giữa các khối) ngay trong note, cạnh phần chữ, không phải dùng công cụ ngoài rồi
dán ảnh (note không nhận ảnh).

## 2. Phạm vi

Trong phạm vi:

- Khung biểu đồ là một khối trong nội dung note.
- Hình: vuông, chữ nhật, tam giác, hình thoi, tròn, oval.
- **Đường thẳng rời**: kéo hai đầu tùy ý, không gắn vào hình.
- Đường nối giữa hai hình qua 4 điểm nối của mỗi hình, 4 kiểu đầu mũi tên.
- Bảng nổi khi bấm vào đường nối hoặc hình; đổi kích thước bằng cách kéo tại các điểm nối.
- (đề xuất) Chữ trong hình và nhãn trên đường nối.
- (đề xuất) Hoàn tác, làm lại; nhân bản; xóa bằng phím `Delete`; bám lưới.

Ngoài phạm vi (để sau): vẽ tay, đường gấp khúc vuông góc, nét đứt và độ dày nét, chọn nhiều hình và căn lề, xuất
ảnh, hình mẫu, giao diện điện thoại.

## 3. Phương án

| Phương án | Ưu | Nhược |
|---|---|---|
| **React Flow (`@xyflow/react`, đã có)** — chọn | Không thêm thư viện; sẵn điểm nối, đầu mũi tên, bảng nổi, điểm kéo đổi cỡ; MIT | Tự vẽ 6 hình và đường rời; cần xử lý CSS zoom (mục 8) |
| Excalidraw | Bảng vẽ làm sẵn, MIT | Thư viện mới, nặng (khoảng 344 KB nén theo công cụ phân tích bên thứ ba); giao diện riêng, khó làm đúng điểm nối và bảng nổi đã mô tả |
| tldraw | Đầy đủ | Bản chạy thật cần khóa bản quyền; bản miễn phí phải xin và giữ logo |

Không thêm thư viện mới.

## 4. Khung biểu đồ trong note

- Thêm bằng nút **Chèn biểu đồ** trên thanh công cụ soạn: khung trống xuất hiện tại chỗ con trỏ và vào ngay trạng
  thái sửa.
- (đề xuất) Chỉ đặt ở cấp ngoài cùng của note: không nằm trong bảng, danh sách, trích dẫn.
- Rộng bằng vùng soạn; cao mặc định 360 px, kéo mép dưới để đổi (200–1200 px).
- Cột số dòng tính cả khung là **một** dòng.
- Hai trạng thái, để cuộn note không bị khung giữ chuột:
  - **Xem**: hình tĩnh, lăn chuột cuộn note; hình rộng hơn khung thì thu nhỏ cho vừa.
  - **Sửa**: bấm vào khung để vào (bấm trúng hình thì chọn luôn hình đó); `Esc` hoặc bấm ra ngoài để thoát. Kéo nền để trượt, có nút đưa hình về giữa
    khung. Không phóng to bằng lăn chuột.
- Thanh của khung (khi sửa): thêm 6 loại hình, công cụ đường thẳng, toàn màn hình, xóa biểu đồ.

```
┌ [▢][▭][△][◇][○][⬭][╱]  ·············  [vừa khung][⛶][🗑] ┐
│   ┌───────┐                 ◇                            │
│   │ Bước 1 ●───────────────▶●  ●                          │
│   └───────┘                 ◇                            │
└──────────────────── kéo để đổi chiều cao ────────────────┘
```

## 5. Thao tác

### 5.1. Hình

- Bấm nút hình thì hình xuất hiện giữa phần đang thấy, cỡ mặc định; kéo thân hình để đặt. Vuông và tròn luôn đều
  cạnh.
- Bấm vào hình hiện bảng nổi: **Đổi hình**, **Màu viền**, **Màu nền**, **Resize**, **Xóa**, và (đề xuất)
  **Nhân bản**.
- **Đổi hình** giữ vị trí, kích thước và đường nối. Đổi sang vuông hoặc tròn thì lấy theo cạnh ngắn hơn.
- **Resize**: 4 điểm nối tạm thành điểm kéo, không nối được; cạnh đối diện đứng yên. Vuông, tròn giữ tỉ lệ. Thoát
  bằng `Esc` hoặc bấm ra ngoài hình.
- (đề xuất) Bấm đúp để gõ chữ trong hình (tối đa 200 ký tự, tự xuống dòng, căn giữa).
- Xóa hình thì xóa luôn các đường nối của hình.

### 5.2. Đường nối

- Mỗi hình có 4 điểm nối trên, phải, dưới, trái (nằm trên đường viền), hiện khi rê chuột hoặc đang chọn.
- Kéo từ điểm nối này sang điểm nối của **hình khác**. Không nối hình với chính nó; hai điểm nối đã có đường (bất kể
  chiều) thì không tạo thêm.
- Nối xong hiện ngay bảng chọn kiểu:

| Kiểu | Đầu nhọn |
|---|---|
| Đường thẳng | Không có |
| Mũi tên phải | Ở điểm thả chuột |
| Mũi tên trái | Ở điểm bắt đầu |
| Hai đầu | Cả hai |

  (đề xuất) Đóng bảng mà không chọn thì giữ **mũi tên phải**.
- Đường nối là đoạn thẳng, đi theo hình khi hình được kéo hoặc đổi cỡ.
- Bấm vào đường hiện bảng nổi: **Kiểu**, **Màu**, **Xóa**. (đề xuất) Bấm đúp để gõ nhãn.

### 5.3. Đường thẳng rời

- Chọn công cụ ╱ rồi giữ chuột kéo trên nền. Vẽ xong công cụ tự tắt.
- Kéo một đầu để đổi điểm đầu, điểm cuối; kéo thân để dời cả đường. Không bám vào hình.
- Bấm vào đường hiện bảng nổi: **Màu**, **Xóa**, và (đề xuất) **Kiểu** đầu mũi tên giống đường nối.

### 5.4. Bàn phím (đề xuất)

`Delete` xóa đối tượng đang chọn; `Ctrl+Z`, `Ctrl+Y` hoàn tác, làm lại (chung lịch sử với phần chữ: mỗi thao tác
vẽ là một bước); `Ctrl+D` nhân bản; `Ctrl+S` lưu như hiện tại. Đang gõ chữ trong hình thì các phím này thuộc ô chữ.

## 6. Màu

Dùng lại `ColorSwatches` và 6 màu đang có của Free mindmap (`--color-mind-*`: đỏ, cam, vàng, xanh lá, xanh dương,
tím), cộng "Không màu" (viền và đường: màu chữ mặc định; nền: trong suốt). Nền là bản nhạt của cùng màu
(`color-mix`), để chữ đọc được ở cả 4 theme. Không thêm token màu, không thêm component dùng chung.

## 7. Dữ liệu và an toàn

- Biểu đồ lưu **ngay trong JSON nội dung note** (khối `diagram`), nên tự lưu, nút Save, chống ghi đè và quyền theo
  chủ giữ nguyên. **Không migration, không API mới.**
- Một biểu đồ gồm: `height`, danh sách `shapes` (mã, loại, x, y, rộng, cao, màu viền, màu nền, chữ), `links` (mã,
  hình và điểm nối ở hai đầu, kiểu đầu, màu, nhãn), `lines` (mã, hai đầu, kiểu đầu, màu).
- Quy tắc kiểm đặt ở `src/modules/notes/domain/`, máy chủ dùng chung: chỉ nhận đúng trường và giá trị trong danh
  sách; mã không trùng; đường nối phải trỏ tới hình có thật; màu là tên trong danh sách, không nhận chuỗi CSS. Mỗi
  cạnh hình 24–2000 px, tọa độ trong khoảng ±10.000.
- Trần mỗi biểu đồ: 100 hình, 100 đường rời, 200 đường nối; chữ 200 ký tự. Trần 200 KB mỗi note giữ nguyên (biểu đồ
  đầy trần, mọi ô chữ kín 200 ký tự, khoảng 100 KB).
- Chữ hiển thị như văn bản thường, không diễn giải HTML.
- Chép, cắt, dán khung biểu đồ trong trình soạn phải giữ được dữ liệu; dữ liệu dán vào cũng qua cùng bộ kiểm.

## 8. Rủi ro phải kiểm trước: CSS zoom

Ứng dụng phóng to, thu nhỏ bằng CSS `zoom` trên trang. React Flow đo vị trí điểm nối bằng
`getBoundingClientRect` nhưng đo cỡ hình bằng `offsetWidth` (`@xyflow/system`), hai cách này lệch đơn vị khi zoom
khác 100%. Đây là suy ra từ mã; kết quả thử ở cuối mục.

Bước đầu tiên của kế hoạch là thử trên trình duyệt ở 75%, 100%, 125%. Nếu lệch: đặt zoom ngược
(`zoom: 1 / mức zoom`) lên vùng vẽ và cho React Flow tự phóng theo mức zoom của ứng dụng. Nếu vẫn không đạt thì
dừng và bàn lại.

**Kết quả thử (2026-12-15, Chrome 156):** kết luận của bước đầu (cần zoom ngược) **sai**. Bước đó chỉ đo khi mức zoom
của React Flow bằng mức zoom ứng dụng; khi khung tự thu vừa nội dung (mức zoom React Flow khác) điểm nối lệch 29 px
ở 125%. Chrome từ bản 128 đã quy đổi toạ độ theo CSS zoom, nên **không bù gì cả**: lệch 0 px ở 90%, 100% và 125%
cả ở chế độ xem lẫn sửa, kéo hình, kéo nối đúng. Mã không còn zoom ngược. Trình duyệt cũ hơn Chrome 128 chưa thử.

## 9. Giới hạn Cloudflare gói Free

- Không thêm endpoint, subrequest, kết nối database.
- CPU: máy chủ thêm phần kiểm biểu đồ, tăng tuyến tính theo số đối tượng và bị chặn bởi trần 200 KB. Đo trên Node
  khi làm: note 195 KB có biểu đồ đầy trần, `JSON.parse` + `parseDoc` + `JSON.stringify` mất 1,0 ms (giữa), chậm
  nhất 3,1 ms; CPU thật trên Workers chỉ đo được sau khi phát hành.
- Phần vẽ tải riêng (lazy), note không có biểu đồ không tải thêm. File tĩnh, không tính vào CPU Workers.

## 10. Phát hành

Không cần migration. Bản web cũ không hiểu khối biểu đồ nên **không mở được** note có biểu đồ (nó kiểm nội dung khi
tải, `sync/api.ts`), vì vậy **đừng tạo note có biểu đồ từ localhost đang nối Supabase trước khi push**; sau khi phát
hành thì tải lại các tab đang mở.

## 11. Kiểm thử

- TDD cho `domain/` (kiểm dữ liệu, thêm, đổi, xóa hình và đường, đổi cỡ), khối trong trình soạn (chèn, chép dán,
  hoàn tác, số dòng) và bảng thao tác.
- Kéo nối, kéo đổi cỡ, kéo đường rời không kiểm được trong jsdom: kiểm trên trình duyệt với database `_test`, ở
  4 theme, 3 mức zoom và toàn màn hình.
- Trước khi xong: typecheck, `npm test`, `npm run test:db`, build; cập nhật BRD (NOTE-09 trở đi),
  `TRACEABILITY.md`, `CHANGE_LOGS.md`, version stamp.

## 12. Phần để người làm quyết

Cách chia component, hình dạng SVG, cỡ mặc định, bước lưới, icon Phosphor cho từng nút, chi tiết vị trí bảng nổi.
