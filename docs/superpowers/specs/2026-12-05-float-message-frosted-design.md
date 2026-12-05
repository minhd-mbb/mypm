# Float message và frosted blur (đợt A) — thiết kế ngắn

Trạng thái: **đã duyệt** ngày 2026-12-05, kèm điều chỉnh: giữ `FooterNotice` (mục 5). Dấu **(AI)** là điểm AI tự quyết, chưa trao đổi; chủ dự án đổi được.

## 1. Mục đích

- Một cách báo tin ngắn dùng chung cho cả ứng dụng: hiện nhanh rồi tự đóng.
- Hiệu ứng frosted blur bật được trên bề mặt nổi.
- Một tài liệu tra thuộc tính các component dùng chung.

**Không làm:** đăng nhập, đổi mật khẩu, quản lý user (đợt B, C); thay thanh Hoàn tác, lỗi cạnh ô nhập, trạng thái
lưu, `FooterNotice`; lịch sử thông báo; nút hành động trong float message; thêm thư viện.

## 2. Phương án

| Cách | Được / mất | Chọn |
|---|---|---|
| Dựng trên Radix Toast | Thư viện đã có; sẵn trình đọc màn hình, bàn phím, tạm dừng khi trỏ, dùng được khi hộp thoại mở. Phải theo cách của thư viện | **Chọn** (chủ dự án, 2026-12-05) |
| Tự viết | Tự do thứ tự, hiệu ứng; tự lo tiếp cận và hộp thoại đang mở | Không |
| Thư viện thông báo khác | Hiệu ứng sẵn; thêm dependency | Không |

## 3. Float message

Gọi từ bất kỳ đâu (component, hook, store):

```ts
const id = floatMessage.show({ content: 'Đã lưu feedback', timeout: 5, highlight: 'success' });
floatMessage.dismiss(id);
floatMessage.dismissCategory('default');
```

| Thuộc tính | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `content` | chuỗi | bắt buộc | Chỉ hiện dạng chữ, không nhận HTML |
| `startEvent` | `'action'` \| `'load'` | `'action'` | Hiện ngay khi gọi; `'load'` chờ trang tải xong, đã tải xong thì hiện ngay |
| `timeout` | số giây | `10` | Tự đóng. Chức năng của ứng dụng truyền `5` |
| `highlight` | `false` \| `'success'` \| `'warning'` \| `'error'` \| `'info'` | `false` | Viền màu và icon theo kiểu |
| `location` | `'top-right'` \| `'bottom-right'` \| `'top-center'` | `'top-right'` | Vị trí |
| `order` | 1–10 | `5` | Số lớn nằm trên; bằng nhau thì cái mới nằm trên |
| `category` | chuỗi | `'default'` | Để đóng cả nhóm |
| `closeButton` | boolean | `true` | Nút đóng trước khi hết giờ |
| `frosted` | 0–100 | `30` | Độ đục của lớp nền, xem mục 4 |

Cách hiển thị:

- Bo góc 12px **(AI)**, chữ căn trái, rộng theo nội dung, tối đa 100 ký tự một dòng rồi xuống dòng; màn hẹp thì
  rộng tối đa bằng màn hình trừ lề.
- Nền theo theme sáng, tối, có frosted blur.
- Trượt vào từ mép gần nhất (góc phải: từ mép phải; giữa trên: từ mép trên) và trượt ra về mép đó, 290ms (0,7 lần
  tốc độ chuẩn 200ms). Bật giảm chuyển động thì không trượt.
- Trỏ hoặc focus vào thì tạm dừng đếm giờ.
- Kiểu nhấn không chỉ truyền bằng màu: có icon (`CircleCheck`, `TriangleAlert`, `CircleAlert`, `Info`) và chữ ẩn
  cho trình đọc màn hình. Màu **(AI)**: `success` và `info` dùng token trạng thái Done, In Progress; `warning`,
  `error` thêm vào `tokens.css` các token `status-warning`, `status-error` theo giá trị đã ghi sẵn ở `UI-DESIGN.md`
  mục 1.4 (viền và icon dùng màu chữ của token vì mục đó chưa có màu viền).
- Nằm trên hộp thoại và bảng trượt; bấm vào không làm đóng chúng.
- **(AI)** Cùng `content`, `category`, `location` đang hiện thì không chồng thêm, chỉ đếm giờ lại (tránh một chồng
  "Đã dời…" khi bấm mũi tên liên tục).
- **(AI)** Phím Alt+T đưa focus tới vùng thông báo (F8 giữ cho thanh Hoàn tác).
- **(AI)** Đăng xuất hoặc hết phiên thì đóng hết, vì nội dung có tên công việc.

Giới hạn đã biết: `bottom-right` trùng chỗ thanh Hoàn tác; các thông báo chuyển sang đều dùng `top-right` nên không
đụng. `top-right` che nút ở đầu trang trong lúc hiện.

## 4. Frosted blur

- Thuộc tính `frosted` trên float message, `Dialog`, `Drawer`: số 0–100 là **độ đục của lớp nền theo theme**;
  `true` là 30. `Dialog`, `Drawer` mặc định tắt nên giao diện hiện tại không đổi.
- Phần dưới bị làm nhòe 16px **(AI)**. Trình duyệt không hỗ trợ `backdrop-filter` thì nền đục hẳn **(AI)**.
- Một lớp CSS dùng chung; khi code tham khảo kỹ thuật của skill `frosted-glass-backdrop-filter`.
- Rủi ro: nền đục 30% trên nội dung dày có thể khó đọc. Đo tương phản ở cả sáng và tối; dưới AA (4,5:1) thì báo
  chủ dự án, không tự đổi mặc định.

## 5. Phân chia thông báo

`FooterNotice` **giữ lại**, dành riêng cho thông báo đã lưu (chủ dự án, 2026-12-05). Mọi thông báo khác dùng float
message, `timeout: 5`.

**(AI)** Hiểu "thông báo Đã lưu" là xác nhận sau khi người dùng bấm **Save** và database đã nhận:

| Nơi | Thông báo | Hiện ở |
|---|---|---|
| Bảng chi tiết | `Đã cập nhật “…”` | Thanh trạng thái (giữ nguyên) |
| Bảng thêm mới | `Đã thêm …`, `Đã thêm n mục` | Thanh trạng thái (giữ nguyên) |
| Việc lặp lại | `Đã lưu “…”`, `Đã thêm công việc lặp lại “…”` | Thanh trạng thái (giữ nguyên) |
| Feedback | `Đã lưu feedback` | Thanh trạng thái (giữ nguyên) |
| Việc lặp lại | `Đã xóa “…”` | Float, `success` |
| Check-in | `Đã check-in “…”` / `Chưa check-in được …` | Float, `success` / `error` |
| Đổi thứ tự | `Đã dời “…” …` | Float, `success` |
| Mindmap thêm nhanh | lỗi / `Đã thêm …, đang bị bộ lọc ẩn` | Float, `error` / `warning` |

## 6. Tài liệu

- `docs/COMPONENTS.md`: thuộc tính, mặc định, ví dụ gọi của float message và mọi component trong `shared/ui/`,
  `shared/layout/`.
- `UI-DESIGN.md`: danh mục giữ tên component và trỏ sang file trên cho thuộc tính **(AI)** (tránh ghi hai nơi);
  thêm mục frosted, float message và ngoại lệ thời lượng 290ms. Component riêng của module Dự án giữ như cũ.
- `AGENTS.md`: thêm quy tắc "Chức năng có hiển thị thông báo phải dùng float message với `timeout = 5` giây; riêng thông báo đã lưu dùng
  `FooterNotice`"; thêm
  `docs/COMPONENTS.md` vào bảng tài liệu cần đọc; component mới hoặc đổi thuộc tính thì cập nhật file đó.
- `brd/BRD_myPM.md`: THEM-09 đổi "lỗi báo ở thanh trạng thái" thành float message; THEM-08 giữ nguyên.

## 7. Mã, kiểm thử, ảnh hưởng

- Mới: `src/shared/lib/floatMessage.ts` (trạng thái, lệnh gọi), `src/shared/ui/FloatMessages.tsx` (vùng hiển thị,
  gắn một lần ở `App`).
- Test viết trước: mặc định của thuộc tính, thứ tự, tự đóng, tạm dừng, nút đóng, đóng theo nhóm, `load`, không chồng
  trùng, `frosted` ở `Dialog`, `Drawer`; sửa test của các thông báo chuyển sang float.
- Thử trên trình duyệt: ba vị trí, khi hộp thoại mở, 375px và 1366px, sáng và tối.
- Không đổi API, schema; không ảnh hưởng giới hạn Cloudflare (chỉ giao diện). An toàn: nội dung chỉ hiện dạng chữ.
