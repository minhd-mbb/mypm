# Thiết kế — Làm nổi nhánh đang mở ở Danh sách

| | |
|---|---|
| Ngày | 2026-11-28 |
| Yêu cầu | REQ-20261128-28 |
| Duyệt | Chủ dự án duyệt ngày 2026-11-28, kèm đổi quy tắc 1 (chỉ nút mũi tên) |

Chỗ đánh dấu **(AI chọn)** chưa được bàn; xem lại khi duyệt.

## 1. Mục đích

Khi mở một nhánh trên Danh sách, tập trung vào đúng nhánh đó.

Ngoài phạm vi: các view khác; đổi cách mở đóng, đánh số TT, quy tắc trạng thái.

## 2. Quy tắc

1. **Chỉ khi mở bằng nút mũi tên** ở đầu tên thì object đó thành **nhánh đang chọn** (chủ dự án đổi
   ngày 2026-11-28). Chỉ nhánh mở bằng mũi tên sau cùng được chọn; mở bằng mũi tên một nhánh con trong
   khung thì khung thu về nhánh con. Bấm chỗ trống vẫn mở, đóng nhánh nhưng **không** chọn **(AI chọn:
   giữ nguyên khung đang có)**.
2. Nhóm dòng của nhánh đang chọn gồm object đó và mọi cấp dưới đang hiện. Một khung viền **1px màu
   nhấn của giao diện** (`--color-bg-primary`) bao cả nhóm, từ cột TT đến cột Tiến độ **(AI chọn:
   gồm cả cột TT)**.
3. Dòng ngoài nhóm để trống từ cột Trạng thái đến Tiến độ (điện thoại: hai cột ngày). TT, tên và dấu
   Urgent vẫn hiện.
4. Đóng nhánh đang chọn, hoặc đóng một cấp trên của nó, bằng cách nào cũng vậy **(AI chọn)**: bỏ
   chọn, mọi dòng hiện đủ.
5. Đóng một nhánh con bên trong khung thì khung giữ nguyên **(AI chọn)**. Đóng hoặc mở nhánh ngoài
   khung: mở bằng mũi tên thì khung chuyển sang nhánh mới (quy tắc 1), đóng thì khung giữ
   nguyên **(AI chọn)**.
6. Chưa chọn nhánh nào (mới vào trang, sau khi bấm "Mở đến", đổi phạm vi, tải lại, rời Danh sách) thì
   mọi dòng hiện đủ, không có khung **(AI chọn: đổi phạm vi và rời view cũng bỏ chọn)**.

Hệ quả: ở dòng ngoài khung không đổi được trạng thái và ngày; muốn đổi thì đóng nhánh đang chọn, mở
nhánh đó, hoặc dùng bảng chi tiết.

## 3. Các phương án

**Khi mở nhiều nhánh:** A. chỉ nhánh mở sau cùng được làm nổi: tập trung, khung không chồng nhau;
B. mọi nhánh đang mở: so sánh được, khung lồng nhau. **Chủ dự án chọn A.**

**Khi đóng nhánh đang chọn:** A. hiện đủ lại: dễ đoán; B. khung lùi lên cấp cha: giữ ngữ cảnh, phải
đóng dần. **Chủ dự án chọn A.**

**Cách vẽ khung:** viền trên các ô của nhóm dòng; không dùng lớp phủ đặt tuyệt đối vì dễ lệch khi
cuộn hoặc đổi cỡ cột **(AI chọn, chỉ có một cách hợp lý)**.

## 4. Kiểm thử và tài liệu

- Test trước: chọn khi mở, chuyển sang nhánh khác, thu vào nhánh con, bỏ chọn khi đóng, ô để trống,
  lớp viền ở dòng đầu và cuối, "Mở đến" bỏ chọn.
- Kiểm trên trình duyệt: 375px và 1366px, sáng và tối, dòng Urgent nằm trong khung.
- Cập nhật `BRD_myPM.md` 3.4, `UI-DESIGN.md` mục 8, `TRACEABILITY.md`, `CHANGE_LOGS.md`,
  `version.json`.
