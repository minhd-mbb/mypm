# Thiết kế: sửa ngày và số ngày của mục cha

Ngày 2026-11-28. Trạng thái: **đã duyệt**. Yêu cầu: REQ-20261128-31. Chữ **(AI chọn)** đánh dấu
điểm AI tự quyết, cần xem khi duyệt.

## 1. Mục đích

Đổi được ngày bắt đầu, ngày kết thúc, số ngày của mục cha; các cấp dưới tự co giãn theo cùng tỷ lệ và luôn
nằm trong khoảng của cha.

## 2. Phương án tính cho cấp dưới

| Cách | Mô tả | Đánh đổi |
|---|---|---|
| **A (đề xuất)** | Co giãn **hai mốc** (đầu và cuối) của từng mục cuối nhánh theo tỷ lệ, tính thẳng theo mục đang sửa | Con chạm đầu hoặc cuối cha vẫn chạm sau khi sửa; số ngày của con có thể lệch 1 ngày so với tỷ lệ |
| B | Co giãn vị trí bắt đầu và số ngày, làm tròn riêng | Đúng số ngày hơn nhưng làm tròn có thể khiến cha kết thúc sớm hơn ngày vừa nhập |
| C | Tính lần lượt từng cấp | Làm tròn cộng dồn qua mỗi cấp |

## 3. Quy tắc ngày của mục cha (giữ như cũ)

- Bắt đầu = ngày bắt đầu sớm nhất, kết thúc = ngày kết thúc muộn nhất của cấp dưới **chưa Cancelled**, cộng
  dồn từ cấp thấp nhất lên. Mọi con Cancelled thì tính từ tất cả con.
- Đổi trạng thái một mục (ví dụ Cancelled → In Progress) thì ngày mục cha tính lại ngay.

## 4. Khi sửa mục cha

Gọi `S`, `D` là ngày bắt đầu và số ngày cũ của mục được sửa; `S'`, `D'` là giá trị mới; `f = D' / D`.
Ngày bắt đầu là ngày đầu tiên, ngày kết thúc là ngày cuối cùng của số ngày.

Với mỗi mục cuối nhánh bên dưới, bắt đầu cách `S` là `o` ngày, dài `d` ngày:

- đầu mới `a = làm tròn(o × f)`, giới hạn từ 0 đến `D' − 1`;
- cuối mới (không tính) `b = làm tròn((o + d) × f)`, giới hạn từ `a + 1` đến `D'`;
- mục mới bắt đầu `S' + a`, dài `b − a` ngày. Nửa ngày làm tròn lên.

Mục cấp giữa tính lại từ các mục cuối nhánh, nên mọi cấp luôn nằm trong cha.

**Ví dụ.** Cha 20/6–29/6 (10 ngày). Sửa bắt đầu thành 22/6: còn 8 ngày, `f = 0,8`.

| Mục con | Trước | Sau |
|---|---|---|
| Con 1 | 20/6–23/6 (4 ngày) | 22/6–24/6 (3 ngày) |
| Con 2 | 24/6–29/6 (6 ngày) | 25/6–29/6 (5 ngày) |

- Chỉ **dời** (giữ số ngày) thì `f = 1`: cả nhánh dời đúng số ngày đó, như hiện nay.
- Mục con ngắn nhất còn 1 ngày; cha quá ngắn thì các con chồng lên nhau **(AI chọn)**.
- Con đã Cancelled **giữ nguyên ngày**, vì không tham gia tính ngày cha. Khi bật lại, cha tính lại và có thể
  rộng ra. Mọi con đều Cancelled thì co giãn tất cả **(AI chọn)**.
- Con đã Done cũng co giãn như mục khác **(AI chọn)**.
- Làm tròn khiến thu rồi giãn lại **không về đúng ngày cũ**. Vì vậy sau mỗi lần co giãn có **Hoàn tác** trong
  10 giây, dùng lại cách của đổi trạng thái cả nhánh; không hỏi xác nhận trước **(AI chọn)**.

## 5. Nơi sửa

| Nơi | Thao tác trên mục cha |
|---|---|
| Danh sách (màn hình rộng) | Ô Bắt đầu, Kết thúc sửa được; đổi một đầu thì giữ đầu kia |
| Gantt | Kéo mép thanh để co giãn; kéo thân thanh để dời |
| Lịch tháng | Kéo mép sự kiện để co giãn; kéo thân để dời |
| Bảng chi tiết | Ô Bắt đầu, Kết thúc, **Số ngày** |
| Mindmap | Không sửa ngày |

- Ô **Số ngày** (cho mọi mục): giữ ngày bắt đầu, tính lại ngày kết thúc. Nhận số nguyên từ 1 đến 3650; áp
  dụng khi rời ô hoặc Enter **(AI chọn)**.
- Nhập ngày bắt đầu **muộn hơn** ngày kết thúc của mục cha: dời cả nhánh, giữ số ngày **(AI chọn)**. Mục cuối
  nhánh giữ như nay (kết thúc bằng bắt đầu).
- Bỏ nhãn "Bắt đầu (dời cả nhánh)": đổi ô Bắt đầu của cha giờ làm đổi số ngày. Muốn dời cả nhánh thì kéo trên
  Gantt hoặc Lịch.
- Trong lúc kéo trên Gantt, các cấp trên và dưới xem trước ngay. Thiết bị cảm ứng: Gantt vẫn chỉ để xem.

## 6. Lưu dữ liệu

Ngày và số ngày **tự lưu** sau 5 giây không thao tác, tối đa 30 giây; mọi mục bị co giãn đi chung một gói.
Bấm Save (tên, mô tả) thì gửi luôn phần đang chờ. Không đổi API, database; API ghi cả gói bằng một câu lệnh.

## 7. Kiểm thử

- Vitest: ví dụ ở mục 4; thu, giãn, dời; nhiều cấp; con 1 ngày; con Cancelled; cha luôn đúng ngày vừa nhập và
  không con nào vượt ra ngoài.
- React Testing Library: Danh sách, bảng chi tiết (số ngày), Gantt, Hoàn tác.
- Trình duyệt: kéo trên Gantt và Lịch với database local.

## 8. Ngoài phạm vi

Bỏ qua ngày nghỉ, cuối tuần; phụ thuộc giữa các mục; khóa ngày một mục con.
