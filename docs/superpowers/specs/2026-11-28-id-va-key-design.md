# Thiết kế — ID và key của object

| | |
|---|---|
| Ngày | 2026-11-28 |
| Yêu cầu | REQ-20261128-25 |
| Duyệt | Chủ dự án duyệt ngày 2026-11-28 |

Chỗ đánh dấu **(AI chọn)** chưa được bàn; xem lại khi duyệt.

## 1. Mục đích

Mỗi object từ Space đến Subtask có hai cách nhận dạng mới:

- **ID** cho phần mềm: nền tảng cho liên kết trực tiếp và thao tác thẳng tới object sau này.
- **Key** cho người dùng: dễ nhớ, dùng để trao đổi.

## 2. Mục tiêu và ngoài phạm vi

Mục tiêu: mọi object, kể cả dữ liệu đang lưu trong trình duyệt, có ID và key đúng quy tắc; key đúng sau
khi kéo đổi cha.

Ngoài phạm vi: liên kết trực tiếp theo ID; đổi mã chuỗi hoặc cấu trúc URL; sửa Space key, Project
key; tạo, xóa object; tìm theo key.

Coi là thất bại nếu: hai object trùng ID hoặc key; một số đã cấp được trao cho object khác; mất thay đổi
người dùng đã lưu; ID xuất hiện trên giao diện.

## 3. Quy tắc

| Mã | Quy tắc |
|---|---|
| ID-01 | ID là số nguyên dương, duy nhất trên toàn ứng dụng, không bao giờ cấp lại |
| ID-02 | ID không hiển thị ở đâu trên giao diện. Được phép nằm trong liên kết trực tiếp (làm sau) |
| ID-03 | Mã chuỗi hiện tại (`s1-p1-e1`) và URL giữ nguyên; ID là cách nhận dạng thêm |
| KEY-01 | Space key và Project key gồm chữ A–Z viết hoa, 1 đến 8 ký tự, duy nhất trên toàn hệ thống (chung một tập cho cả hai loại) |
| KEY-02 | Key đầy đủ ghép theo cấp bằng dấu `-`: `ABC`, `ABC-XYZ`, `ABC-XYZ-2`, `ABC-XYZ-2-3`, `ABC-XYZ-2-3-1` |
| KEY-03 | Số của Epic, Task, Subtask = số lớn nhất **đã từng cấp** dưới cha đó cộng một; không cấp lại |
| KEY-04 | Chuyển cha: mục được chuyển nhận số mới ở cha mới; cấp dưới giữ số riêng nên key đầy đủ đổi theo phần đầu; key cũ không dùng lại |
| KEY-05 | Chuyển Project sang Space khác: giữ project key, phần space key đổi. Quay về Space cũ thì ra lại key cũ; project key không bao giờ cấp cho Project **khác** |
| KEY-06 | Key chỉ hiển thị trong bảng chi tiết, không hiển thị ở các view |

## 4. Các phương án

| Phương án | Được | Mất |
|---|---|---|
| **1. Lưu từng đoạn, ghép khi hiển thị** | Key không lệch với vị trí; ít ghi dữ liệu; Project đổi Space tự đúng | Tìm theo key ở database phải tách chuỗi, tra từng cấp |
| 2. Lưu cả chuỗi key | Tìm theo key đơn giản | Chuyển cha phải viết lại mọi cấp dưới; sót là sai |

**Chủ dự án chọn phương án 1**, cùng hướng với trạng thái cha tính khi đọc.

## 5. Dữ liệu

### 5.1. Trường mới

| Trường | Nằm ở | Ý nghĩa |
|---|---|---|
| `uid` | mọi object | ID. Tên trong mã là `uid` vì `id` đã dùng cho mã chuỗi **(AI chọn)** |
| `code` | Space, Project | Phần chữ của key |
| `no` | Epic, Task, Subtask | Số của riêng object dưới cha hiện tại |
| `lastChildNo` | Project, Epic, Task | Số lớn nhất đã cấp cho con; vẫn giữ khi hết con |
| `lastUid` | store, ngoài danh sách object | ID lớn nhất đã cấp; được lưu |

Key đầy đủ không lưu.

### 5.2. Cấp phát khi nạp dữ liệu

Một hàm thuần bổ sung phần còn thiếu, dùng cho cả dữ liệu mẫu và dữ liệu đã lưu:

- Duyệt theo cây, cha trước con, con theo thứ tự hiện có; nên kết quả lần nào cũng như nhau.
- Thiếu `uid`: lấy `lastUid + 1`. Thiếu `no`: lấy số kế tiếp của cha. Thiếu `code`: lấy theo bảng mẫu
  (mục 6); object không có trong bảng nhận cụm chữ chưa dùng **(AI chọn)**.
- Giá trị đã có thì giữ. `uid`, `no` hoặc `code` **bị trùng** thì object đứng sau được cấp giá trị mới,
  không bỏ dữ liệu **(AI chọn)**.
- `lastUid` và `lastChildNo` không bao giờ nhỏ hơn giá trị lớn nhất đang dùng.

### 5.3. Kiểm tra và tương thích

- Dữ liệu đã lưu thiếu các trường mới vẫn hợp lệ. Trường **sai kiểu** (số không nguyên dương, `code`
  không khớp `A–Z`, 1–8 ký tự) thì coi là hỏng và dùng dữ liệu ban đầu, như quy tắc hiện nay.
- Giữ `version: 1`.
- Quay lại bản cũ: bản cũ giữ các trường trên object nhưng bỏ `lastUid`, và chuyển cha mà không đổi
  số. Bản mới tính lại `lastUid` từ giá trị lớn nhất và sửa số trùng. Chấp nhận được vì chưa có chức
  năng xóa **(AI chọn)**.
- "Đặt lại dữ liệu" xóa toàn bộ, nên các bộ đếm về như ban đầu **(AI chọn)**.

### 5.4. Chức năng tạo, xóa sau này

Tạo: lấy ID và số qua cùng bộ đếm; nhập `code` mới và kiểm tra KEY-01. Xóa: phải lưu `code` đã bỏ vào
danh sách không dùng lại. Chưa dựng danh sách đó vì chưa có chức năng xóa **(AI chọn)**.

## 6. Key của dữ liệu mẫu **(AI chọn)**

| Object | Key |
|---|---|
| Space Công việc | `CONGVIEC` |
| Cổng khách hàng, Ứng dụng nội bộ | `CONGKH`, `NOIBO` |
| Space Cá nhân | `CANHAN` |
| Sửa nhà, Học tiếng Nhật | `SUANHA`, `NHATNGU` |

Ví dụ Subtask đầu tiên: `CONGVIEC-CONGKH-1-1-1`.

## 7. Giao diện

- Bảng chi tiết thêm dòng **Key** ngay trên ô Tên, chỉ đọc, bôi chọn và sao chép được; key dài thì
  xuống dòng **(AI chọn)**. Không thêm nút sao chép **(AI chọn)**.
- Không đổi gì ở các view. Không component mới.

## 8. Kiểm thử

- Vitest: định dạng key đủ năm cấp; cấp phát cho dữ liệu cũ, giữ giá trị đã có, sửa trùng; ID duy nhất;
  chuyển cha (số mới, cấp dưới đổi phần đầu, không lấy lại số cũ, cha hết con vẫn giữ bộ đếm); Project đi
  rồi về; kiểm tra dữ liệu sai kiểu; dữ liệu cũ nạp lại giữ nguyên tên đã sửa.
- React Testing Library: bảng chi tiết hiện key, không hiện ID; view Danh sách không hiện key.
- Thủ công: kéo đổi cha trên Mindmap rồi xem key; dữ liệu lưu từ bản trước; 375px và 1366px.

## 9. Tài liệu cập nhật cùng

`BRD_myPM.md` (mục mới về ID và key), `TRACEABILITY.md`, `CHANGE_LOGS.md`, `version.json`.

## 10. Để người làm quyết

Chia file trong `domain/`, tên hàm.
