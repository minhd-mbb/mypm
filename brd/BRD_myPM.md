# BRD — MyPM

Tài liệu yêu cầu nghiệp vụ tổng của MyPM. Khi một chức năng đủ lớn hoặc phức tạp, tách thành file
BRD riêng trong thư mục `brd/` và để lại liên kết tại đây.

| | |
|---|---|
| Cập nhật | 2026-11-28 |
| Chủ sở hữu | Chủ dự án (người dùng chính) |

Quy ước trạng thái:

- **Đã làm** — có trong mã nguồn hiện tại.
- **Tương lai** — ý tưởng đã ghi nhận, chưa làm, chi tiết còn có thể thay đổi.
- **Đề xuất** — nội dung do AI đề xuất để lấp chỗ trống, chưa được chủ dự án duyệt.

---

## 1. Tầm nhìn và phạm vi

MyPM là **super app phục vụ nhu cầu cá nhân**. Chức năng đầu tiên là quản lý dự án; sau đó mở rộng
thêm quản trị người dùng, xác thực, nhập xuất dữ liệu, quiz, báo cáo và các chức năng khác.

Kênh sử dụng:

- **Web** trên PC và điện thoại: có **toàn bộ** chức năng.
- **Ứng dụng Android** (làm sau web): chỉ đưa lên **một phần** chức năng, danh sách chọn sau.

Quy mô dự kiến (theo `CODING_STANDARD_AI.md`): dưới 100 người dùng, dưới 50 người truy cập đồng thời.

## 2. Ràng buộc nền tảng

| Nội dung | Quyết định |
|---|---|
| Giai đoạn hiện tại | Web chạy local, lưu vào PostgreSQL local qua API; dữ liệu giả lập |
| Database | PostgreSQL; khi đưa lên mạng dùng Supabase **chỉ để lưu trữ và truy vấn** |
| Không dùng của Supabase | Đăng nhập, phân quyền RLS, realtime, lưu file |
| Hosting dự kiến | Cloudflare (gói Free): host web, chạy API trên Workers, nối Supabase qua Hyperdrive (chốt ngày 2026-11-28) |
| Không dùng của Cloudflare | Xác thực qua email và các dịch vụ khác ngoài Workers, Hyperdrive |
| Module mới | Phải thảo luận mức độ hỗ trợ của Cloudflare trước khi làm |

Hosting ban đầu dự kiến là Vercel, đến 2026-11-28 chuyển hướng sang Cloudflare.

---

Tài liệu liên quan: [AGENTS.md](../AGENTS.md), [UI-DESIGN.md](../UI-DESIGN.md),
[CODING_STANDARD_AI.md](../CODING_STANDARD_AI.md), [QUY_TRINH_PHAT_TRIEN.md](../QUY_TRINH_PHAT_TRIEN.md),
[TRACEABILITY.md](../TRACEABILITY.md).

### 2.1. Yêu cầu phi chức năng

| Mã | Yêu cầu |
|---|---|
| NFR-01 | Dùng tốt trên trình duyệt máy tính và điện thoại, kiểm ở 375px và 1366px |
| NFR-02 | Giao diện theo `UI-DESIGN.md`: token màu riêng của MyPM, icon Lucide, sáng và tối, chữ đạt WCAG AA |
| NFR-03 | Code và an toàn thông tin theo `CODING_STANDARD_AI.md` |
| NFR-04 | Repo công khai: không chứa secret, dữ liệu thật hay nội dung của tổ chức khác |
| NFR-05 | Hiển thị số phiên bản (`Build yymmdd.hhmm`) ở đáy ứng dụng để theo dõi phiên bản |
| NFR-06 | Ưu tiên dựng sẵn và tái sử dụng component, đối tượng; component mới phải được thảo luận trước |
| NFR-07 | An toàn thông tin theo OWASP Top 10, áp dụng ngay từ lúc viết code |
| NFR-08 | Phát triển theo Superpowers (TDD); test bằng Vitest và React Testing Library |

---

### 2.2. Module và địa chỉ — Đã làm

Mỗi chức năng lớn là một module, URL dạng `<domain>/<module>/<chức năng>`.

| URL | Màn hình |
|---|---|
| `/projects/list`, `/projects/calendar`, `/projects/gantt`, `/projects/mindmap` | Bốn view dự án |
| `?scope=<id>`, `?item=<id>` | Phạm vi đang xem, mục đang mở chi tiết |
| `/mindmaps`, `/mindmaps/<id>` | Free mindmap (mục 3.20); `/mindmaps` mở bản vẽ sửa gần nhất |
| `/notes?folder=<id>&note=<id>` | Notes (mục 3.23); thiếu `folder` là folder gốc |
| `/reports/checkin?view=week\|month&date=<ngày>` | Báo cáo check-in (mục 3.15) |
| `/settings/appearance`, `/settings/data` | Chọn giao diện: Sáng, Tối, Pastel Brown, Grey Paper (nút ở header xoay vòng cùng thứ tự); hướng dẫn nạp lại dữ liệu mẫu |
| `/settings/holidays` | Ngày lễ, chỉ Superadmin (mục 3.19) |

- URL gốc và `/projects` chuyển tới view mở gần nhất.
- URL không tồn tại hiện trang không tìm thấy; tham số không hợp lệ bị loại khỏi URL.
- Module dự kiến sau: quiz. Chưa tạo màn hình trống.

---

## 3. Quản lý dự án

### 3.1. Mô hình phân cấp — Đã làm

`Space → Project → Epic → Task → Subtask`

Mỗi mục có: tên, mô tả, ngày bắt đầu, ngày kết thúc (tính cả ngày cuối), trạng thái
(To Do, In Progress, Done, Cancelled, Hold), cờ Urgent và **Assignee** (người phụ trách, gõ tự do tối đa 100 ký
tự, mỗi mục một giá trị riêng, không kế thừa). Quy tắc:
[BRD_projects_status.md](BRD_projects_status.md).

### 3.1.1. ID và key — Đã làm

Mỗi object từ Space đến Subtask có **ID** cho phần mềm và **key** cho người dùng.

| Mã | Quy tắc |
|---|---|
| ID-01 | ID là số nguyên dương, duy nhất trên toàn ứng dụng, không bao giờ cấp lại |
| ID-02 | ID không hiển thị trên giao diện. Được phép nằm trong liên kết trực tiếp (**Tương lai**) |
| ID-03 | Mã chuỗi hiện tại (`s1-p1-e1`) và URL giữ nguyên; ID là cách nhận dạng thêm |
| KEY-01 | Space key gồm chữ A–Z, 1–8 ký tự. Project key gồm A–Z và 0–9, 1–12 ký tự. Viết hoa, không khoảng trắng, duy nhất trên toàn hệ thống (chung cho cả hai loại) |
| KEY-02 | Key đầy đủ ghép theo cấp bằng `-`, ví dụ `ABC-XYZ-2-3-1` |
| KEY-03 | Số của Epic, Task, Subtask = số lớn nhất đã từng cấp dưới cha đó cộng một; không cấp lại |
| KEY-04 | Chuyển cha: mục được chuyển nhận số mới; cấp dưới đổi phần đầu của key; key cũ không dùng lại |
| KEY-05 | Project sang Space khác giữ project key; quay về thì ra lại key cũ; project key không cấp cho Project khác |
| KEY-06 | Key chỉ hiển thị trong bảng chi tiết |

Space key, Project key của mục đã xóa được nhớ và không cấp lại. Chưa có: sửa key.

### 3.2. Quy tắc nghiệp vụ

Quy tắc trạng thái và cờ Urgent (ST-01 đến ST-17) nằm ở [BRD_projects_status.md](BRD_projects_status.md).

| Mã | Quy tắc |
|---|---|
| BR-01 | Mục có con: bắt đầu = ngày bắt đầu sớm nhất, kết thúc = ngày kết thúc muộn nhất trong các ngày đang có của con trực tiếp không bị Cancelled (mọi con Cancelled thì tính từ tất cả con); hai mốc ngược nhau thì lấy ngày sớm nhất và muộn nhất trong mọi ngày; không con nào có ngày thì mục cha trống |
| BR-02 | Mục có con: trạng thái tính từ các con, xem ST-05 đến ST-07 |
| BR-03 | Tiến độ là **% hoàn thành** (số nguyên 0–100). Mục cuối nhánh: nhập trực tiếp (BR-11). Mục cha: trung bình % của các mục cuối nhánh bên dưới, tính theo số ngày (mục thiếu ngày tính 1 ngày), bỏ mục và nhánh Cancelled; còn mục chưa đạt 100 thì tối đa 99, có mục lớn hơn 0 thì tối thiểu 1 |
| BR-04 | Mọi mục đổi được ngày bắt đầu, ngày kết thúc và số ngày; mục cha đổi thì cấp dưới co giãn (BR-09). Trạng thái mục cha chỉ đặt được To Do, Cancelled cho cả nhánh (ST-03, ST-04) |
| BR-05 | Dời mục cha thì toàn bộ con cháu dời cùng số ngày |
| BR-06 | Ngày không bắt buộc: mục mới để trống cả hai ngày, không lấy theo cha; xóa được ngày của mục không có con. Đủ hai ngày thì ngày kết thúc không được trước ngày bắt đầu. Thiếu một ngày thì Số ngày là "—" |
| BR-07 | Chỉ chuyển một mục sang cha khác đúng cấp trên liền kề; Space không chuyển được |
| BR-08 | Mục cha mất con cuối cùng thì giữ lại ngày và trạng thái đã tính (ST-13) |
| BR-09 | Đổi số ngày của mục cha: hai mốc đầu, cuối của mỗi mục cuối nhánh đang tham gia tính ngày co giãn theo cùng tỷ lệ, làm tròn tới ngày, mỗi mục còn ít nhất 1 ngày và nằm trong khoảng của cha. Mục Cancelled giữ nguyên, trừ khi mọi con đều Cancelled. Có Hoàn tác 10 giây |
| BR-10 | Đổi **Số ngày** giữ ngày bắt đầu, nhận 1–3650. Ngày bắt đầu mới muộn hơn ngày kết thúc: mục cha dời cả nhánh, mục cuối nhánh còn 1 ngày |
| BR-11 | Mục cuối nhánh: % và trạng thái liên kết hai chiều. Done là 100, To Do là 0; từ Done sang In Progress, Hold còn 99. Nhập 100 thành Done; nhập 1–99 khi To Do, Done thành In Progress; nhập 0 khi Done thành To Do; còn lại giữ trạng thái. Cancelled giữ % và không sửa được |

### 3.3. Chọn phạm vi và chi tiết — Đã làm

- Cột module chỉ hiện icon, tên hiện ngay khi trỏ hoặc focus; menu trượt trên điện thoại hiện cả chữ.
- Thanh bên hiển thị MyPM (tất cả) → Space → Project → Epic, mặc định mở đến Project; chọn nút nào thì các view
  hiển thị phạm vi đó.
- Trình duyệt nhớ view và phạm vi cuối cùng, đóng mở ở Danh sách, Gantt, Mindmap và thanh bên, nhóm đang làm
  nổi. Không nhớ bộ lọc.
- Từ 1024px, kéo mép phải của cây thư mục để đổi độ rộng từ 160 đến 256px (bàn phím: mũi tên, Home, End; bấm đúp về rộng nhất); trình duyệt nhớ độ rộng.
- Bấm vào một mục để mở bảng chi tiết (ở Mindmap: bấm nút bút): sửa tên, Assignee, mô tả; sửa ngày, số ngày, % và trạng thái theo BR-04, BR-10, BR-11;
  bật tắt Urgent.
- Đáy bảng chi tiết: **Save**, **Reset** (bỏ chữ tên, Assignee, mô tả chưa lưu) bên trái; **Xóa** bên phải.
- Khi vùng của module (sau thanh trái và cây) rộng từ 920px, bảng chi tiết **ghim bên phải** thay vì che nội dung (UIX-08); hẹp hơn hoặc đang toàn màn hình thì vẫn là bảng trượt. Bảng có thêm dòng **Check-in** và số ngày làm việc còn lại.

### 3.4. Views — Đã làm

| View | Yêu cầu |
|---|---|
| Danh sách | Bảng dạng cây, mở đến từng cấp bằng "Mở đến"; mở, đóng từng nhánh bằng cách bấm chỗ trống ở cột Công việc. Cột theo thứ tự TT, Công việc, **Trạng thái**, **Chuyển**, **Check-In**, Bắt đầu, Kết thúc, Số ngày, %, Tiến độ; tiêu đề căn giữa, viết hoa, chữ 11px, một dòng. Bấm tiêu đề Công việc, Trạng thái, Bắt đầu, Kết thúc, Số ngày, % để sort (SRT-01). Cột Trạng thái hiện tên trạng thái viết hoa, căn giữa, chỉ đậm ở mục **không có mục con** đang In Progress, Hold hoặc hiện Urgent. Cột Chuyển đổi trạng thái bằng chữ chỉ thị T, P, D, C, H có tooltip, trạng thái hiện tại có nền xám (mục cha theo ST-03, ST-04). Tên mục Done, Cancelled gạch giữa. Trên màn hình rộng: sửa ngày của mọi mục (bấm vào ô ngày là mở lịch; gõ tay thì áp dụng khi Enter hoặc rời ô); sửa **Số ngày** của mọi mục (BR-04, BR-09, BR-10): gõ số 1–3650, hoặc bấm vào ô rồi kéo thanh trượt 0–30 hiện ngay dưới (thả chuột hoặc Enter thì lưu, 0 thành 1, số lớn hơn 30 thì núm ở mức tối đa, Esc hoặc bấm ra ngoài khi đang chỉnh thanh thì bỏ). Nội dung cột Chuyển, Bắt đầu, Kết thúc, Số ngày căn giữa; chữ chỉ thị đang trỏ vào có nền đậm màu trạng thái; **%** của mục cuối nhánh hiện trong ô có viền, bấm vào là mở thanh trượt chốt 0–100 bước 10 (BR-11; chọn chốt, thả chuột hoặc Enter thì lưu, Esc hoặc bấm ra ngoài thì bỏ). Ô ngày và Số ngày trông như chữ, trỏ hoặc focus mới hiện viền. Nút khung ở đầu tên mục có cấp dưới (không mở, đóng nhánh) khoanh mục đó cùng cấp dưới đang hiện: chỉ nhóm này hiện thông tin từ cột Trạng thái và có khung màu nhấn; bấm lại nút, hoặc bấm vào một dòng ngoài khung, thì hiện đủ lại ([thiết kế](../docs/superpowers/specs/2026-12-01-key-khung-assignee-design.md)). Bảng vừa khung: tên dài xuống dòng, chỉ cuộn ngang khi khung hẹp hơn 1020px (cảm ứng 1160px); khung hẹp hơn 1000px thì ẩn nhãn cấp; điện thoại ít cột và cắt tên dài bằng `…`. Phần trống dưới bảng có đường kẻ ngang. TT đánh số theo bảng đang hiện, từ Epic trở xuống: `1`, `1.1`, `1.1.1`. Tay nắm đổi thứ tự ở góc ô TT (ORD-02). Vùng bảng hẹp thì ẩn bớt cột (UIX-09); dòng của mục đang xem tô nhạt, có vạch ở mép trái |
| Lịch | Dạng **Tháng** (lưới tháng, chuyển tháng, **Thêm Công việc**, Hôm nay) và dạng **Tuần**; hiện công việc lặp lại bằng badge viết tắt theo từng lần xuất hiện (mục 3.14). Lịch có chú giải riêng, chỉ đọc (Đã làm, Bỏ lỡ, Hôm nay, Chưa đến ngày), không lọc |
| Gantt | Zoom Ngày, Tuần, Tháng; vạch hôm nay; kéo thanh để dời, kéo mép của mọi mục để đổi độ dài; cấp trên và cấp dưới cập nhật trong lúc kéo; Esc để hủy. Mỗi thanh tô dải đậm hơn nền theo % hoàn thành; thanh không có viền, riêng Urgent giữ viền hồng. Từ 768px cột Tên rộng cố định (mặc định 320px), không đổi theo node đang chọn; kéo đường chia để đặt từ 160 đến 560px (bàn phím: mũi tên, Home, End; bấm đúp để đặt vừa nội dung đang hiện, tối đa nửa khung); trình duyệt nhớ độ rộng đã đặt. Dưới 768px cột Tên rộng theo khung (160–288px); focus bàn phím vào tên bị cắt thì hiện đủ. Tay nắm đổi thứ tự ở cột Tên (ORD-02). Ngày thiếu: xem GAN-01…03 |
| Mindmap | Mở, đóng nhánh; zoom, kéo nền; kéo nút sang cha khác đúng cấp. **+** trên Project, Epic, Task tạo ngay mục con (THEM-09) và đưa node mới vào giữa khung. Bấm chữ tên để sửa tại chỗ (Enter hoặc rời ô thì lưu; Esc hoặc để trống thì bỏ). Bấm chỗ khác trên node mở hoặc đóng cấp ngay dưới, kể cả sâu hơn mức ở **Mở đến**; mở, đóng có chuyển động 400ms (luôn chạy, kể cả khi máy giảm chuyển động); nút **Mở đến** sáng theo cấp sâu nhất đang hiện. Nút bút dưới nút đóng, mở (hiện khi trỏ vào node; cảm ứng: ở node đang chọn) mở chi tiết. **Tìm node** theo tên, không phân biệt hoa thường và dấu, tối đa 10 kết quả trong phạm vi và bộ lọc, chọn thì mở nhánh và đưa vào giữa. **Căn node** đang chọn. **Toàn màn hình**, Esc để thoát. Lúc mở và khi đổi **Mở đến**, không tự thu nhỏ dưới 85% (cây tràn khung thì canh theo node gốc, kéo để xem); cây lớn tới mức quanh gốc không thấy cấp con nào thì hiện toàn cảnh. Thả node vào khoảng giữa các node cùng cha thì đổi thứ tự (ORD-02) |
| Kanban | Card là cấp ngay dưới phạm vi đang chọn, kéo thả đổi trạng thái (mục 3.17) |
| Excel | Bảng phẳng sửa trực tiếp, có bản nháp và nút Save (mục 3.18) |

Danh sách, Gantt, Mindmap dùng chung một hàng chú giải trạng thái (badge có icon và tên), đồng thời là bộ lọc; Lịch có chú giải riêng về lần xuất hiện, chỉ đọc.

### 3.4.1. Lọc theo trạng thái và Urgent — Đã làm

| Mã | Quy tắc |
|---|---|
| LOC-01 | Mỗi badge ở hàng chú giải bấm xoay vòng 3 chế độ: lần 1 lọc **có** trạng thái đó, lần 2 lọc **loại trừ**, lần 3 bỏ. Áp dụng cho cả Urgent. Nút **Bỏ lọc** xóa hết |
| LOC-02 | Mục khớp khi thuộc một trong các trạng thái chọn "có" (nếu có chọn), không thuộc trạng thái bị loại trừ, và đúng điều kiện Urgent (có, hoặc loại trừ) |
| LOC-03 | Danh sách, Gantt, Mindmap hiện mục khớp kèm cấp cha làm mờ; lọc không đóng, mở nhánh nào và giữ nhóm đang làm nổi. Lịch hiện việc lặp lại, không phải mục của cây, nên bộ lọc đặt ở đó chỉ tác dụng khi sang view khác |
| LOC-06 | Mục khớp hiện rõ, kể cả Done, Cancelled (Cancelled vẫn gạch ngang) |
| LOC-04 | Bộ lọc dùng chung bốn view, không lưu lại khi tải lại trang; ngày và tiến độ của mục cha không đổi theo bộ lọc |
| LOC-05 | Không mục nào khớp thì báo rõ và có nút Bỏ lọc |

Chi tiết: [thiết kế](../docs/superpowers/specs/2026-11-28-loc-trang-thai-design.md).

### 3.5. Giao diện và trải nghiệm — Đã làm

- Tiếng Việt, chế độ sáng và tối.
- Bố cục riêng cho điện thoại. Trên cảm ứng, Gantt chỉ để xem và chạm để mở chi tiết.

### 3.6. Dữ liệu giả lập — Đã làm

- 2 Space, 4 Project, 12 Epic, 60 Task, 240 Subtask.
- Ngày của Subtask ngẫu nhiên (seed cố định) trong 01/09/2026 – 30/11/2026.
- Có sẵn một số mục Cancelled, Hold và Urgent.
- Nạp vào database bằng lệnh; Cài đặt → Dữ liệu chỉ hướng dẫn lệnh nạp lại (bỏ nút đặt lại để không
  xóa nhầm dữ liệu trên bản đưa lên mạng).

### 3.7. Quản lý dự án — Tương lai

| Chức năng | Mô tả |
|---|---|
| Khôi phục mục | Khôi phục mục đã xóa (đổi thứ tự đã làm: mục 3.12) |
| Dependency | Giữa Epic, Task, Subtask; co kéo ngày bắt đầu và kết thúc theo liên kết |

### 3.12. Thứ tự mục — Đã làm

Một thứ tự dùng chung cho Danh sách, Gantt, Mindmap, thanh bên và mục "Mục con" của bảng chi tiết ([thiết kế](../docs/superpowers/specs/2026-12-02-keo-tha-thu-tu-design.md)).

| Mã | Quy tắc |
|---|---|
| ORD-01 | Các mục cùng cha xếp theo **Rank**: thứ tự tạo, tạo trước ở trên. Đổi ngày không đổi vị trí. Cột TT theo thứ tự đang hiện, key không đổi. Lịch không áp dụng |
| ORD-02 | Đổi thứ tự giữa các mục cùng cha, mục đi cùng cấp dưới: kéo tay nắm ở Danh sách và Gantt (Esc hủy), phím mũi tên lên, xuống khi đang chọn tay nắm, thả node vào khoảng giữa các node cùng cha ở Mindmap. Đang lọc thì thả cuối không đẩy mục qua mục bị ẩn. Kéo thả đổi Rank; cần quyền sửa các mục, người chỉ xem không kéo được |
| ORD-03 | Rank lưu ở database (`sort_order`), mọi người thấy như nhau |
| ORD-04 | Mục mới, mục mới chuyển cha đứng cuối |

| SRT-01 | Danh sách: bấm tiêu đề cột đi vòng tăng → giảm → bỏ. Sort trong từng nhóm cùng cha, đệ quy tới Subtask; ô trống luôn cuối |
| SRT-02 | Sort chỉ đổi cách hiện, nhớ trên trình duyệt, không đổi Rank; đang sort thì không kéo đổi thứ tự |

Gantt với mục thiếu ngày:

| Mã | Quy tắc |
|---|---|
| GAN-01 | Thiếu cả hai ngày: có dòng, không có thanh |
| GAN-02 | Thiếu một ngày: huy hiệu tròn tại ngày đang có |
| GAN-03 | Chỉ bằng chuột, mục không có con: bấm dòng trống đặt **ngày kết thúc**; kéo huy hiệu về phía còn thiếu tạo ngày còn thiếu, kéo phía kia dời ngày đang có. Kéo huy hiệu của mục cha thì dời cả nhánh |

### 3.21. Dependency — Đã làm (local)

Nối phụ thuộc giữa hai mục cùng cấp ([thiết kế](../docs/superpowers/specs/2026-12-13-dependency-design.md)).

| Mã | Quy tắc |
|---|---|
| DEP-01 | Nút **Dependency** ở Danh sách và Gantt mở popup: bên trái cây thư mục kèm ô tìm (Enter tới mục khớp, không phân biệt dấu), bên phải card Node 1 (trước), Node 2 (sau), nút **Đảo thứ tự** và **Kết nối** |
| DEP-02 | Hai mục cùng cấp (trừ Space), ở bất kỳ nhánh nào. Mỗi mục tối đa một mục trước và một mục sau (nối chuỗi A → B → C được). Không nối, không chuyển cha thành vòng (kể cả qua cấp cha); không để hai kết nối ở hai cấp đòi hai ngày khác nhau |
| DEP-03 | Ngày bắt đầu của mục sau = ngày kết thúc của mục trước, tự dời cả nhánh và cả chuỗi, giữ thời lượng; không sửa tay được. Mục trước cần có ngày kết thúc |
| DEP-04 | Mục sau và cấp dưới chỉ chuyển In Progress, Done khi mục trước Done hoặc Cancelled; kiểm ở giao diện và API |
| DEP-05 | Chi tiết hiện **Mục trước**, **Mục sau** và nút **Bỏ kết nối** (ngày giữ nguyên). Nối, bỏ nối cần quyền sửa cả hai mục. Xóa một mục thì mất kết nối, chuyển cha thì giữ |
| DEP-06 | Gantt vẽ mũi tên khi cả hai dòng đang hiện |

### 3.13. Check-in công việc — Đã làm

Nhật ký mỗi lần làm một mục, để sau này thống kê mức độ tham gia theo Epic, Task ([thiết kế](../docs/superpowers/specs/2026-12-02-checkin-design.md)).

| Mã | Quy tắc |
|---|---|
| CHK-01 | Cột **Check-In** ở Danh sách, sau cột Chuyển; mọi cấp, mọi trạng thái đều có nút, mỗi mục tự có số lần, mục cha không cộng dồn. Chưa check-in: ô trống, trỏ vào dòng (hoặc focus) mới hiện icon `Check`, cảm ứng luôn hiện; đã check-in hôm nay thì icon đổi hình (`CircleCheckBig`), tooltip và tên đọc nêu số lần; qua ngày theo giờ máy thì về chưa check |
| CHK-02 | Bấm nút thì hiện popup: ô ghi chú một dòng (không bắt buộc, tối đa 500 ký tự), check-in (Enter cũng được), xem lịch sử, đóng (Esc). Ghi chú chỉ lưu khi check-in; một mục check-in nhiều lần, kể cả trong một ngày |
| CHK-03 | Mỗi lần check-in lưu vào bảng `checkins`: mục, người dùng (từ phiên đăng nhập), giờ do server đặt, ghi chú. Gọi API ngay, không qua hàng đợi tự lưu; icon chỉ đổi khi database đã nhận; lỗi thì popup ở lại và giữ ghi chú |
| CHK-04 | Panel lịch sử bên phải: ngày giờ (giờ máy) và ghi chú, mới trước, 200 lần gần nhất của chính người dùng; xóa từng dòng ngay, không xác nhận. Xóa hết các dòng của hôm nay thì icon về chưa check |
| CHK-05 | Xóa mục thì xóa theo check-in của mục đó (và của cấp dưới) |
| CHK-06 | Thống kê theo ngày, cộng dồn theo cây: mục 3.15; dữ liệu theo cây hiện tại (Task chuyển Epic thì check-in cũ nằm ở Epic mới) |

### 3.16. Khóa phạm vi trên cây — Đã làm (local)

Tập trung vào một nhánh ([thiết kế](../docs/superpowers/specs/2026-12-12-lock-scope-design.md)).

| Mã | Yêu cầu |
|---|---|
| LCK-01 | Nút khóa ở node Space, Project, Epic của cây bên trái, hiện khi trỏ vào node (cảm ứng: ở node đang chọn); khóa thì báo float message `Đã lock tại node {tên}` |
| LCK-02 | Đang khóa: cây chỉ còn node đó và cấp dưới; Danh sách, Gantt, Mindmap, Báo cáo check-in và đường dẫn chỉ hiện từ node đó. Lịch và Cài đặt không áp dụng |
| LCK-03 | Khóa node con thì khóa chuyển xuống; thanh trạng thái có badge cam `Đang lock tại node {tên}. Thoát`; mở khóa bằng Thoát hoặc nút ở node đang khóa |
| LCK-04 | Lưu trên trình duyệt; node không còn thì tự mở khóa. Chỉ lọc hiển thị, không phải phân quyền |

### 3.15. Báo cáo check-in — Đã làm (local)

Xem lại theo tuần hoặc tháng đã check-in công việc nào, bao nhiêu lần, ghi chú gì
([thiết kế](../docs/superpowers/specs/2026-12-05-checkin-report-design.md), [lọc theo cây](../docs/superpowers/specs/2026-12-12-checkin-report-tree-design.md)).

| Mã | Yêu cầu |
|---|---|
| RPT-01 | Module **Báo cáo** ở menu bên trái, giữa Free mindmap và Cài đặt; địa chỉ `/reports/checkin` |
| RPT-02 | Kỳ xem: Tuần (mặc định, Thứ Hai đến Chủ nhật) hoặc Tháng; lùi, tiến, Hôm nay; kỳ nằm trên URL; ngày giờ theo giờ máy |
| RPT-03 | Ba con số của kỳ, theo node đang chọn (RPT-08): tổng lần check-in, số ngày có check-in, số công việc |
| RPT-04 | Bảng cây công việc × ngày, bắt đầu từ node đang chọn: node là Epic thì hiện tới Subtask (mở sẵn), chọn Project, Space hoặc tất cả thì chỉ tới Task; đóng mở được từng nhánh; số của mỗi hàng gồm của mục và mọi cấp dưới; mỗi cấp lùi 2 ký tự, có đường chấm nối cha con; có tổng theo hàng và theo ngày. Ba con số và hàng Tổng đếm mỗi lần check-in một lần |
| RPT-05 | Nhật ký theo ngày (mới trước): giờ, tên, ghi chú. Bấm ô, ngày hoặc tên công việc để lọc (cấp trên gồm cả cấp dưới); bấm lại hoặc Bỏ lọc để hết. Bấm tên trong nhật ký mở chi tiết ở Dự án |
| RPT-06 | Chỉ check-in của chính người đăng nhập; mục không còn được cấp thì không hiện; chỉ xem, không sửa, không xóa |
| RPT-07 | Tối đa 1000 lần mới nhất của một kỳ, vượt thì báo. Xóa mục thì mất check-in, số liệu kỳ trước giảm |
| RPT-08 | Cây bên trái như ở Danh sách (MyPM → Space → Project → Epic), không có nút thêm Space; node đang chọn nằm trên URL; bảng, ba con số, hàng Tổng và nhật ký chỉ tính node đó và cấp dưới |
| RPT-09 | Ô có check-in trực tiếp của mục: số trong hình tròn không viền; ô chỉ cộng từ cấp dưới: số không có hình bao |

### 3.22. Báo cáo Hạn công việc — Đã làm (local)

[Thiết kế](../docs/superpowers/specs/2026-12-14-due-report-design.md).

| Mã | Yêu cầu |
|---|---|
| DUE-01 | `/reports/due`, tab **Hạn công việc** cạnh tab **Check-in**, là trang mặc định của module Báo cáo; cây bên trái, chọn node và vùng khóa như báo cáo check-in |
| DUE-02 | Chỉ Epic, Task, Subtask không có cấp dưới, chưa Done, Cancelled; không gồm công việc lặp lại |
| DUE-03 | 10 tiêu chí: Quá hạn, Hôm nay, Tuần này (hôm nay đến Chủ nhật), Tuần sau, Trễ bắt đầu (To Do đã qua ngày bắt đầu), Chưa có hạn, Nguy cơ trễ (hạn trong 7 ngày, dưới 50%), Hold, Đang chờ (mục trước chưa xong), Lâu không check-in (In Progress đã bắt đầu từ 7 ngày trước, 7 ngày gần nhất không check-in; chỉ mục có quyền sửa) |
| DUE-04 | Mỗi tiêu chí một ô kèm số lượng, chọn một, mặc định Quá hạn, nằm trên URL; bảng gồm Công việc (tên, đường dẫn), Trạng thái, Kết thúc, Còn lại (số ngày làm việc còn lại hoặc trễ), %; bấm tên mở Chi tiết; chỉ xem |

### 3.17. Kanban và xuất Excel — Đã làm (local)

[Thiết kế](../docs/superpowers/specs/2026-12-13-excel-kanban-export-design.md).

| Mã | Yêu cầu |
|---|---|
| KAN-01 | `/projects/kanban`: card là các mục ngay dưới phạm vi đang chọn (MyPM: các Space), theo bộ lọc; mục không có cấp dưới thì báo trống |
| KAN-05 | Riêng Kanban, cây bên trái mở được tới Task để bảng hiện Subtask; Task không có nút lock |
| KAN-02 | 5 cột To Do, In Progress, Hold, Done, Cancelled, trong cột theo Rank; card có cấp, tên, Urgent, Assignee, ngày, % |
| KAN-03 | Kéo bằng chuột sang cột khác đổi trạng thái, trong cột đổi Rank; bàn phím trên tay nắm làm được như vậy; cảm ứng không kéo; card trượt 300ms (luôn chạy) |
| KAN-04 | Theo ST-03, ST-04: card có cấp dưới chỉ thả được To Do, Cancelled (hỏi xác nhận, có Hoàn tác), cột khác mờ đi |
| KAN-06 | Cột trạng thái không có card thu thành dải 44px (tên dọc và số 0), kéo card tới thì mở rộng (cột không nhận thì giữ nguyên); cột Hôm nay không thu. Card đang xem có viền nhấn |
| XLS-01 | Nút **Xuất Excel** ở Danh sách và Gantt: file `.xlsx` gồm đúng các dòng đang hiện (phạm vi, lọc, mức mở, sort); tạo trên trình duyệt |
| XLS-02 | File của Gantt có thêm cột thời gian: không quá 31 ngày theo ngày, dài hơn theo tuần, thêm 7 ngày trống phía trước; theo ngày thì tiêu đề thứ Bảy, Chủ Nhật, ngày lễ nền vàng nhạt, hôm nay tím nhạt; thanh tô theo trạng thái, mục một ngày tô một ô; nền dòng: Space, Project xanh nhạt, Epic vàng nhạt, Task xám nhạt, Subtask và mục không có ngày không màu |
| XLS-03 | Bấm **Xuất Excel** thì hỏi xác nhận (số dòng, tên file) rồi mới xuất |

### 3.18. View Excel — Đã làm (local)

| Mã | Yêu cầu |
|---|---|
| SHT-01 | `/projects/excel`: node đang chọn và mọi cấp dưới, theo Rank; không lọc, không đóng nhánh; sort được (SHT-08) |
| SHT-02 | Cột Cấp chỉ đọc; sửa trực tiếp Tên, Assignee, Mô tả, Trạng thái, Urgent, Bắt đầu, Kết thúc, Số ngày, %; ô khóa theo quyền và quy tắc nghiệp vụ |
| SHT-03 | Màu nền dòng phân biệt Space, Project, Epic, Task; Subtask không màu |
| SHT-04 | Thay đổi nằm trong bản nháp; ghi khi bấm **Save** hoặc 60 giây sau thay đổi đầu tiên chưa lưu; **Bỏ thay đổi** xóa nháp |
| SHT-05 | Sang view, module khác (kể cả Back) khi còn nháp: hỏi **Lưu / Không lưu / Ở lại**; đóng tab, trình duyệt: cảnh báo của trình duyệt; đăng xuất: hỏi bỏ nội dung chưa lưu |
| SHT-06 | Phím Enter, mũi tên đổi ô; Alt+Enter xuống dòng trong Mô tả; Esc bỏ chữ đang gõ; dán khối copy từ Excel, ô không sửa được hoặc sai giá trị bị bỏ qua và được đếm; trạng thái mục có cấp dưới không đặt bằng dán |
| SHT-07 | Nút **Toàn màn hình**: bảng phủ kín cửa sổ (che panel trái, thanh chọn view, thanh trạng thái); thoát bằng nút hoặc Esc (đang gõ trong ô thì Esc chỉ bỏ chữ); đổi node bằng đường dẫn vẫn giữ, rời view thì về bình thường |
| SHT-08 | Sort như Danh sách (SRT-01) theo Công việc, Trạng thái, Bắt đầu, Kết thúc, Số ngày, %; nhớ riêng trên trình duyệt; thứ tự chỉ tính lại khi bấm tiêu đề, đổi node hoặc dữ liệu đã lưu đổi |
| SHT-09 | Cột theo phần trăm nên vừa khung, chữ 11–14px theo bề rộng, hẹp hơn 900px mới cuộn ngang; kéo mép cột (hoặc mũi tên) đổi rộng, cột bên phải bù lại, bấm đúp về mặc định, nhớ trên trình duyệt |
| NAV-01 | Kanban và Excel có đường dẫn đủ từ Space tới node đang chọn, phần nào cũng bấm được; bấm ngoài vùng lock thì lock chuyển sang node vừa bấm |

### 3.19. Ngày lễ — Đã làm (local)

[Thiết kế](../docs/superpowers/specs/2026-12-13-holidays-design.md).

| Mã | Yêu cầu |
|---|---|
| HOL-01 | **Cài đặt → Ngày lễ**, chỉ Superadmin: thêm theo khoảng **Từ ngày – Đến ngày** (tối đa 31 ngày) kèm tên, thiếu ngày kết thúc thì một ngày, trùng ngày thì đổi tên |
| HOL-02 | Danh sách xem theo năm; xóa từng ngày, có hỏi xác nhận |
| HOL-03 | Người đã đăng nhập đọc được để file xuất Gantt đánh dấu ngày lễ (XLS-02); không tải được thì vẫn xuất và báo |

### 3.20. Calendar theo ngày kết thúc và Today — Đã làm (local)

[Thiết kế](../docs/superpowers/specs/2026-12-13-recurring-calendar-today-design.md). View **Lịch** của mục 3.14 đổi tên
thành **Recurring**, chức năng giữ nguyên.

| Mã | Yêu cầu |
|---|---|
| CAL-01 | View **Calendar**: ngày kết thúc của node đang chọn và mọi cấp dưới; cây bên trái mở tới Task; lọc và lock như các view khác |
| CAL-02 | Dạng Tháng: mỗi mục một badge ở ngày kết thúc (quá 4 thì "+n"), tên tối đa 2 dòng. Dạng Tuần (T-4 … T+10): danh sách bên trái, hình tròn ở cột ngày kết thúc. Bấm thì mở Chi tiết. Hàng công cụ có Tuần/Tháng, tên tháng, Hôm nay, tháng trước, tháng sau (chỉ ở dạng Tháng); mục đang xem có viền |
| CAL-03 | Kéo badge (Tháng) hoặc hình tròn (Tuần) sang ngày khác để đổi ngày kết thúc, giữ ngày bắt đầu, có Hoàn tác. Từ chối khi trước ngày bắt đầu, hoặc mục cha chưa có ngày bắt đầu; mục cha co giãn ngày cấp con. Người chỉ xem không kéo được |
| TDY-01 | Dấu **Today** riêng từng người (người chỉ xem cũng đánh dấu được), một mục một dấu, không lan xuống cấp dưới, giữ tới khi bỏ; tối đa 200 |
| TDY-02 | Nút **Hôm nay** ở bảng Chi tiết; view **Hôm nay** là bảng Công việc, Trạng thái, Bắt đầu, Kết thúc, Còn lại, Check-in, Hôm nay. Bộ lọc **Của tôi** liệt kê mọi mục đã đánh dấu, theo thứ tự ưu tiên người dùng tự xếp (TDY-04) |
| TDY-03 | Kanban có cột Today ngoài cùng bên phải, ngăn bằng đường kẻ; hiện ở mọi phạm vi; kéo card vào thì đánh dấu, trạng thái không đổi; nút × bỏ dấu |
| TDY-04 | Kéo tay nắm (chuột, cảm ứng) hoặc dùng mũi tên để xếp thứ tự ưu tiên trong view Hôm nay (bộ lọc Của tôi); thứ tự riêng từng người, lưu ở database, cột Today ở Kanban hiện cùng thứ tự; dấu mới xuống cuối, mục Done, Cancelled ở cuối |
| TDY-05 | Mỗi dòng có nút **Check-in**; mục có cấp dưới mở được tại chỗ (mỗi dòng con có check-in), mặc định đóng, nhớ trên trình duyệt |
| TDY-06 | Cột **Còn lại** ghi bằng chữ theo ngày làm việc (trừ thứ Bảy, Chủ nhật, ngày lễ): “Còn 2 ngày”, “Đến hạn hôm nay”, “Trễ 1 ngày” (chữ đỏ); mục Done, Cancelled để trống. Vùng bảng hẹp hơn 720px thì ẩn cột Bắt đầu |
| TDY-07 | Icon cạnh tên việc trên dòng mở Danh sách tại dòng đó (mở nhánh cha, bỏ lọc và khoanh, tô sáng vài giây); mục ngoài vùng khóa thì ở lại và báo |
| TDY-08 | Hàng lọc của view Hôm nay: **Của tôi** (mặc định), **Quá hạn**, **Đến hạn hôm nay**, **Hold**, **Lâu chưa check-in**, **Gấp**; mỗi ô kèm số lượng, nằm trên URL (`?tab=`). Bốn ô giữa dùng đúng quy tắc của Báo cáo (DUE-03); cả năm ô ngoài Của tôi không theo node đang chọn hay vùng khóa, xếp theo hạn, không kéo, cột cuối là nút bật tắt Hôm nay. **Gấp** gồm mọi mục xem được đang bật Gấp, chưa Done, Cancelled |
| NAV-02 | Màn hình rộng: ẩn, hiện cây thư mục của module Dự án bằng nút ở dòng tiêu đề và ở header; nhớ trên trình duyệt |
| NAV-03 | Thanh bên trái (trên avatar; điện thoại: trong menu) có nút phóng to, về 100%, thu nhỏ (80–150%) và toàn màn hình; nhớ trên trình duyệt. Trình duyệt không cho tự vào toàn màn hình khi tải trang: nếu lần trước đang bật thì bật lại ở cú bấm đầu tiên. Khung vẽ Mindmap giữ cỡ riêng |
| NAV-04 | Đầu trang các view Dự án (trừ Lặp lại) có nút chính **Thêm {cấp con}** của node đang chọn; ẩn khi không có quyền hoặc node là Subtask; ở MyPM chỉ Superadmin thấy **Thêm Space** |
| NAV-05 | Cây bên trái ghi ở mỗi node số việc đang mở (Epic, Task, Subtask không có cấp dưới, chưa Done, Cancelled); bằng 0 thì không ghi |
| UIX-02 | Mọi nút bo 8px, chữ thường đầu câu, nút thường có viền, icon Phosphor bên phải; nhóm chọn cách xem nằm trong rãnh (chốt 2027-01-01, thay dạng viên thuốc) |
| UIX-03 | Ô nhập trong form giữ cỡ thường; ô chọn (dropdown) cùng dạng với nút; Mô tả là dữ liệu một dòng, tối đa 256 ký tự; bảng chi tiết và bảng tạo mới tự xuống dòng khi hiển thị, Enter không tạo dòng mới |
| UIX-04 | Cột Today của Kanban: khung ngoài như các cột khác, khung chứa card nền đậm hơn các cột khác, ở mọi theme |
| UIX-05 | Cây thư mục bên trái, Danh sách và Gantt có đường chấm nối cha con, mở, đóng bằng dấu `+`/`−`; Danh sách có cột khoanh riêng ngay sau cột TT (Folder mode không kẻ đường) |
| UIX-06 | Tên view trên cùng là tab chữ; đầu trang hẹp hơn 900px thì xuống dòng riêng; thanh dưới trên điện thoại giữ icon kèm chữ |
| UIX-07 | Nhãn hiển thị bằng tiếng Việt: Hôm nay (Today), Gấp (Urgent), Lịch (Calendar), Lặp lại (Recurring), Lưu (Save), Hoàn lại (Reset), Người phụ trách (Assignee). Các yêu cầu khác trong tài liệu này vẫn gọi theo tên cũ |
| UIX-08 | Bảng chi tiết, thêm mới, lịch sử check-in, việc lặp lại, node mindmap: vùng module rộng từ 920px thì ghim bên phải (320px; từ 1280px là 384px), không che và không khóa nội dung; `Esc` trong bảng thì đóng. Còn chữ chưa lưu mà bấm sang mục, node, view khác thì hỏi Lưu, Bỏ, Ở lại |
| UIX-09 | Danh sách ẩn cột theo bề rộng vùng bảng: dưới 940px ẩn Tiến độ, Số ngày; dưới 820px ẩn thêm %, Check-In, Bắt đầu; cột Chuyển không bao giờ ẩn |
| UIX-10 | Báo cáo và Cài đặt trình bày bằng bảng phẳng; hai trang Báo cáo là tab chữ ở đầu trang; Cài đặt → Giao diện chọn theme bằng rãnh bốn lựa chọn |
| UIX-01 | Nút hai bên thanh công cụ của mọi view cùng cỡ và kiểu với nút lọc trạng thái; nút đang chọn có viền và nền sáng. **Mở đến** (Danh sách, Gantt, Mindmap) sáng theo cấp đang mở; tự đóng mở riêng từng nhánh thì không nút nào sáng |
| FOL-01 | Danh sách có nút **Folder mode** (nhớ trên trình duyệt): chỉ hiện các mục ngay dưới node đang chọn (MyPM là các Space); bấm chỗ trống của dòng thì đi vào mục đó, Subtask không vào được; bấm tên vẫn mở Chi tiết; **Lên một cấp** để quay ra; cây thư mục mở được tới Task. Ẩn "Mở đến" và nút khoanh; lọc, sort, Xuất Excel theo các dòng đang thấy |
| GAN-04 | Cột Tên của Gantt giống Danh sách: nút khoanh nhánh ở mép trái (đang khoanh thì chỉ dòng trong khung vẽ thanh), dấu `+`/`−` hoặc bấm chỗ trống để mở, đóng cấp dưới |

### 3.14. Công việc lặp lại trên Lịch — Đã làm

Việc định kỳ khai báo một lần với luật lặp, hiện từng lần xuất hiện trên Lịch và đánh dấu đã làm từng lần ([thiết kế](../docs/superpowers/specs/2026-12-02-viec-lap-lai-design.md)). Mỗi việc gán vào một Space hoặc Project ([thiết kế](../docs/superpowers/specs/2026-12-05-viec-lap-lai-gan-muc-design.md)); mỗi người dùng chỉ thấy việc của mình.

| Mã | Quy tắc |
|---|---|
| REC-01 | Trường: Tên (bắt buộc), Viết tắt (bắt buộc, 1–7 ký tự), Trạng thái (5 trạng thái như các object khác), Assignee, Mô tả, luật lặp, Ngày bắt đầu (bắt buộc, mặc định hôm nay), Ngày kết thúc (không bắt buộc; sau ngày này không lặp nữa) |
| REC-02 | Luật: "Lặp lại mỗi N [ngày, tuần, tháng, quý, năm]" (N từ 1 đến 365). Tuần: cùng thứ với ngày bắt đầu. Tháng, quý (3 tháng), năm (12 tháng): cùng ngày số với ngày bắt đầu (tháng ngắn thì lấy ngày cuối tháng), hoặc theo thứ (thứ nào của tuần thứ mấy, hoặc cuối cùng, của tháng). Mọi kiểu hàng ngày, mỗi x ngày, hàng tuần, mỗi x tuần, thứ X hàng tháng, hàng tháng, mỗi x tháng, hàng quý, mỗi x quý, hàng năm đều biểu diễn được |
| REC-03 | Chỉ lưu luật; các lần xuất hiện tính bằng hàm thuần `occursOn` (web và API dùng chung). To Do, In Progress có đủ các lần trong khoảng bắt đầu–kết thúc; Done, Cancelled, Hold chỉ còn các lần từ hôm nay trở về trước |
| REC-04 | Lịch tháng: badge viết tắt trong ô ngày (quá 4 badge thì "+n"), nút **Thêm Công việc** cạnh **Hôm nay**; bấm badge mở panel kèm ngày. Lịch dạng Tuần: ngày chạy ngang T-4 … T+10, ngày quá khứ nền tối hơn, hôm nay có viền, mỗi việc một hàng, việc Done hoặc Cancelled không còn lần nào trong khung thì ẩn |
| REC-05 | Mỗi lần xuất hiện có dấu "đã làm" riêng (bảng `recurring_marks`), đánh dấu và bỏ đánh dấu trong panel, gọi API ngay; chỉ từ hôm nay trở về trước; server kiểm ngày đó đúng là một lần xuất hiện. Chưa tải được dấu thì ngày quá khứ, hôm nay hiện trung tính và có nút Thử lại, không báo "bỏ lỡ". Badge: đã làm (icon check, màu Done), quá khứ chưa làm = bỏ lỡ (icon cảnh báo, màu Cancelled), hôm nay chưa làm (viền), tương lai (xám) |
| REC-06 | Panel: tạo, sửa (Save, Reset), xóa (xác nhận, dấu cũng bị xóa); xem trước các lần tới theo luật đang nhập; đóng khi còn sửa dở thì hỏi Lưu, Bỏ, Ở lại |
| REC-07 | Sửa luật: dấu cũ giữ nguyên theo ngày; ngày không còn là lần xuất hiện thì dấu còn trong database nhưng không hiện |
| REC-08 | Tạo mới bắt buộc **Gán cho** một Space hoặc Project được cấp (mặc định theo mục đang chọn). Việc cũ chưa gán hiện ở mọi nơi cho tới khi được gán |
| REC-09 | Lịch chỉ hiện việc gán vào mục đang chọn hoặc cấp trên của nó: việc của Space hiện ở Space và mọi Project bên trong, việc của Project chỉ hiện từ Project trở xuống; ở MyPM chỉ hiện việc gán Space, kèm nút mở từng Project đang có việc |
| REC-10 | Xóa Space, Project xóa luôn việc lặp lại gán vào đó (của mọi người) và dấu đã làm; chuyển Project thì việc đi theo |

### 3.9. Thêm và xóa mục — Đã làm

| Mã | Quy tắc |
|---|---|
| THEM-01 | Nút **+** trên mỗi mục (trừ Subtask) ở Danh sách, Gantt, Mindmap mở bảng thêm cấp ngay dưới (Mindmap: xem THEM-09); Lịch không có |
| THEM-02 | Bấm **Save** mới tạo, mục chỉ hiện sau khi database nhận. Ngày điền sẵn bằng ngày của cha, trạng thái To Do |
| THEM-03 | Thêm Project phải nhập key A–Z, 0–9, 1–12 ký tự, chưa từng dùng (KEY-01) |
| XOA-01 | Nút **Xóa** trong bảng chi tiết; xóa một mục là xóa toàn bộ cấp dưới |
| XOA-02 | Subtask: xóa ngay trên màn hình, **Hoàn tác** 10 giây, hết hạn hoặc có thao tác khác mới xóa trong database |
| XOA-03 | Task trở lên: hộp xác nhận nêu số mục cấp dưới, xóa hẳn, không hoàn tác |
| XOA-04 | ID, số và key đã cấp không dùng lại. Không xóa được Space cuối cùng |

Thêm Space và thêm nhiều ([thiết kế](../docs/superpowers/specs/2026-11-29-them-space-them-nhieu-design.md)):

| Mã | Quy tắc |
|---|---|
| THEM-04 | Nút **+** ở dòng **MyPM** trên thanh bên thêm Space; bắt buộc key chưa từng dùng |
| THEM-05 | Epic, Task, Subtask thêm nhiều bằng chữ: số dấu `-` là độ sâu (tối đa 3 cấp), không nhảy cấp |
| THEM-06 | Mỗi dòng `tiêu đề, bắt đầu, kết thúc, số ngày`; chỉ tiêu đề bắt buộc, thiếu ngày lấy theo cha; tối đa 50 dòng |
| THEM-07 | Xem bảng phân tích trước khi tạo; còn lỗi thì không tạo; tạo tất cả hoặc không gì |
| THEM-09 | Mindmap: **+** trên Project, Epic, Task hiện ngay `Epic mới`, `Task mới`, `Subtask mới` (ngày để trống, To Do), ô tên mở sẵn; chưa gọi database. Lưu sau 15 giây không thao tác thêm (tối đa 60 giây), và ngay khi mở bảng chi tiết hoặc rời view. API từ chối thì node biến mất kèm lý do; mất mạng thì giữ và gửi khi có mạng. **+** trên Space vẫn mở bảng thêm vì Project cần key |
| THEM-08 | Save ở bảng thêm, sửa: database nhận thì đóng bảng, báo kết quả ở thanh trạng thái; lỗi thì bảng ở lại |

Chi tiết: [thiết kế](../docs/superpowers/specs/2026-11-28-them-xoa-object-design.md).

### 3.8. Lưu dữ liệu — Đã làm (local)

| Mã | Quy tắc |
|---|---|
| SAVE-01 | Dữ liệu dự án lưu trong database; trình duyệt chỉ giữ tùy chọn giao diện |
| SAVE-02 | Trạng thái, Urgent, ngày, kéo thả, chuyển cha: tự lưu sau 5 giây không thao tác, tối đa 30 giây |
| SAVE-03 | Tên, Assignee, mô tả: lưu khi bấm Save; đóng bảng chi tiết khi chưa Save thì hỏi Lưu, Bỏ, Ở lại |
| SAVE-04 | Thanh trạng thái: tên database và số phiên bản bên trái; trạng thái lưu (`Saved`, đang chờ, đang lưu, lỗi) bên phải; không hiện tình trạng kết nối |
| SAVE-05 | Lưu lỗi thì bỏ thay đổi chưa lưu và tải lại dữ liệu; chữ tên, Assignee, mô tả đã gõ được giữ để thử lại |
| SAVE-06 | Nhiều nơi cùng sửa: ai lưu sau thì thắng |
| SAVE-07 | Chuyển giữa PostgreSQL local và Supabase bằng biến `DB_TARGET`; Supabase luôn xác minh TLS, cấm lệnh xóa dữ liệu |
| SAVE-08 | Tên mục không được trống hoặc chỉ gồm khoảng trắng, cả khi thêm và khi sửa: giao diện không cho lưu, API từ chối |

Chi tiết: [DATA_WRITE_POLICY.md](../docs/DATA_WRITE_POLICY.md).

### 3.10. Đăng nhập — Đã làm (local)

| Mã | Quy tắc |
|---|---|
| AUTH-01 | Đăng nhập bằng tên và mật khẩu; tài khoản do Superadmin tạo (mục 4); không tự đăng ký |
| AUTH-02 | Chưa đăng nhập: chỉ thấy trang đăng nhập; mọi API trả 401 rỗng, kể cả kiểm tra tình trạng |
| AUTH-03 | Phiên hết sau 24 giờ không dùng, tối đa 7 ngày; đăng xuất, đổi mật khẩu hoặc khóa tài khoản thu hồi phiên |
| AUTH-04 | Sai 5 lần (cùng tên và địa chỉ) hoặc 20 lần (cùng địa chỉ) trong 15 phút thì chặn 15 phút |
| AUTH-05 | Hết phiên giữa chừng: không mất thay đổi chưa lưu, đăng nhập lại thì gửi tiếp |
| AUTH-06 | Sau một lần sai phải nhập đúng mã xác nhận (ảnh chữ tự vẽ) mới được kiểm mật khẩu; username sai 5 lần trong 15 phút từ mọi địa chỉ cũng phải nhập mã |
| AUTH-07 | Báo rõ: sai username hoặc password; tài khoản chưa active (chỉ khi mật khẩu đúng); sai mã. Cùng câu lặp lại thì kèm số lượt |
| AUTH-08 | Menu avatar có Đổi mật khẩu (2 bước) và Đăng xuất (hỏi xác nhận trước); mật khẩu tối thiểu 8; đổi xong buộc đăng nhập lại |
| AUTH-09 | Phiên bị thu hồi: hiện “User cần đăng nhập lại”, chỉ có nút Đăng nhập lại, bỏ thay đổi chưa lưu |

Chi tiết: [đặc tả đăng nhập](mypm-auth-spec.md). Chạy trên Cloudflare: đã phát hành
([hướng dẫn](../docs/DEPLOY_CLOUDFLARE.md)).

### 3.11. Feedback giai đoạn beta — Đã làm (local), tạm thời

| Mã | Quy tắc |
|---|---|
| FB-01 | Link Feedback ở thanh trạng thái, chỉ khi đã đăng nhập; mở popup có ô nhập lớn và nút Save |
| FB-02 | Mỗi người dùng một bản: mở lại thấy nội dung đã lưu, Save ghi đè; nội dung trắng là xóa; tối đa 20.000 ký tự |
| FB-03 | Không tải được bản cũ thì không cho lưu; lưu lỗi thì giữ nội dung đang gõ |

Gỡ khi phát hành rộng. Chi tiết: [thiết kế](../docs/superpowers/specs/2026-11-29-feedback-beta-design.md).

### 3.20. Free mindmap — Đã làm (local)

Sơ đồ cây tự do, không gắn với Space, Project hay công việc. Chi tiết:
[thiết kế](../docs/superpowers/specs/2026-12-14-free-mindmap-design.md).

| ID | Yêu cầu |
|---|---|
| FMM-01 | Module **Free mindmap** ở menu bên trái, dưới Dự án. Cột phải menu là danh sách bản vẽ của người đăng nhập, mới sửa trước: tạo, đổi tên, xóa (có xác nhận). Tối đa 100 bản vẽ mỗi người |
| FMM-02 | Bản vẽ của ai người đó thấy, kể cả Superadmin cũng không xem được của người khác; người chỉ xem (viewer) vẫn dùng được cho bản vẽ của mình |
| FMM-03 | Node gốc là bản vẽ. **+** thêm `Ý mới` và mở sẵn ô tên; bấm chữ tên để sửa; kéo sang node khác để đổi cha, thả giữa các node cùng cha để đổi thứ tự. Tối đa 500 node mỗi bản vẽ |
| FMM-04 | Bảng node (nút bút): tên, ghi chú tối đa 500 ký tự, một trong sáu màu hoặc không màu; áp dụng ngay, không có nút Save. Xóa node xóa cả nhánh, có **Hoàn tác** |
| FMM-05 | **Mở đến** 1, 2, 3, Tất cả; đóng mở nhánh nhớ trên trình duyệt; **Tìm node**; **Căn node**; **Toàn màn hình** |
| FMM-06 | Tự lưu sau 15 giây không sửa (tối đa 60 giây), và ngay khi đổi bản vẽ, ẩn hoặc đóng trang, đăng xuất. Bản vẽ đã bị sửa hoặc xóa ở nơi khác thì không ghi đè: báo và cho **Tải lại** |

### 3.23. Notes — Đã làm (local)

Khu ghi chép riêng của từng người, tổ chức như folder trên Windows. Chi tiết:
[thiết kế](../docs/superpowers/specs/2026-12-15-notes-design.md),
[thiết kế một thanh bên](../docs/superpowers/specs/2027-01-01-notes-mot-thanh-ben-design.md).

| ID | Yêu cầu |
|---|---|
| NOTE-01 | Module **Notes** ở menu bên trái, dưới Free mindmap. Bấm icon vào folder gốc; rê chuột (hoặc phím mũi tên) hiện bảng các folder cấp 1 |
| NOTE-02 | Note và folder của ai người đó thấy và dùng, kể cả Superadmin cũng không xem được của người khác; viewer vẫn dùng được note của mình |
| NOTE-03 | Folder tối đa 3 cấp dưới gốc; note đặt được ở gốc và mọi cấp. Tối đa 200 folder, 1.000 note mỗi người |
| NOTE-04 | Hai cột: **một cây trên thanh bên gồm folder và note** (kéo đổi độ rộng 200–480 px, ẩn hiện được), và trình soạn. Tạo, đổi tên, chuyển (kéo thả hoặc hộp thoại), xóa hẳn có xác nhận; đường dẫn phân cấp trên header; sắp theo Tên hoặc Ngày sửa. Folder đóng sẵn, note của folder chỉ tải khi mở; folder đã mở được nhớ |
| NOTE-05 | Soạn thảo WYSIWYG có bảng; vùng gõ có màu nền riêng và cột số dòng bên trái (mỗi dòng gõ Enter, hàng bảng, dòng khối mã một số); nội dung tối đa 200 KB, không có ảnh và file đính kèm |
| NOTE-06 | Mỗi note có tiêu đề (tối đa 200 ký tự) và nội dung; chỉ lưu định dạng trong danh sách cho phép |
| NOTE-07 | Tự lưu sau 15 giây không sửa (tối đa 60 giây), nút **Save** và `Ctrl+S` lưu ngay; bản đã sửa hoặc xóa ở nơi khác thì không ghi đè: báo và cho **Tải lại** |
| NOTE-08 | Nút toàn màn hình cho trình soạn |
| NOTE-09 | **Chèn biểu đồ**: khung biểu đồ nằm trong nội dung note (chỉ ở cấp trên cùng), cao mặc định 360 px, kéo đổi 200–1.200 px, nút toàn màn hình riêng; tối đa 100 hình, 100 đường rời, 200 đường nối; mỗi biểu đồ chiếm một số dòng; xem thì khung tự thu vừa nội dung, bấm vào hình để chuyển sang sửa |
| NOTE-10 | Hình: vuông, chữ nhật, tam giác, thoi, tròn, oval; kéo để dời (bám lưới 10), gõ chữ bằng bấm đúp (tối đa 200 ký tự). Bấm hình hiện bảng nhỏ: đổi hình, màu viền, màu nền (6 màu của Free mindmap hoặc không màu), Resize (kéo bốn điểm nối; vuông và tròn giữ tỉ lệ), nhân bản, xóa |
| NOTE-11 | Đường nối: mỗi hình có 4 điểm nối (trên, phải, dưới, trái); kéo giữa hai điểm nối của hai hình khác nhau thì tạo đường nối (mặc định có mũi tên phải, không tạo trùng hoặc nối vào chính nó). Bấm đường nối hiện bảng: đường thẳng, mũi tên phải, mũi tên trái, hai đầu, màu đường, xóa; bấm đúp để ghi nhãn. Xóa hình thì xóa các đường nối của nó |
| NOTE-12 | Đường thẳng rời: chọn công cụ **Vẽ đường thẳng**, kéo trên nền (ngắn hơn 10 px thì không tạo); kéo thân để dời, kéo từng đầu để đổi; bảng nhỏ: kiểu đầu, màu, xóa |
| NOTE-13 | Trong khung biểu đồ: `Delete`/`Backspace` xóa đối tượng đang chọn, `Ctrl+Z`/`Ctrl+Y` hoàn tác và làm lại cùng bộ với note, `Ctrl+D` nhân bản, `Esc` lùi từng nấc (đổi cỡ, công cụ đường, bỏ chọn, thoát toàn màn hình biểu đồ, thoát sửa) mà không thoát toàn màn hình của note |
| NOTE-14 | Khung biểu đồ có viền đường kẻ mờ nét đứt, mặc định không màu nền; nút **Màu nền khung** (6 màu của Free mindmap hoặc không màu) ở thanh khung khi sửa, lưu cùng biểu đồ |
| NOTE-15 | Nút **Di chuyển lên** và **Di chuyển xuống** cạnh **Sửa biểu đồ** dời khung đi một dòng (một khối ở cấp trên cùng) trong note; khóa ở đầu note và khi chỉ còn dòng trống cuối; `Alt`+`↑`/`↓` khi nút đang focus; một bước hoàn tác; giữ nguyên trạng thái sửa và focus sau khi dời; khóa khi biểu đồ đang toàn màn hình (đã thay cách kéo-thả bằng hai nút này theo góp ý của chủ dự án) |
| NOTE-16 | Đường nối là đường cong mềm (Bézier) để không đè lên hình; đường thẳng rời vẫn thẳng |
| NOTE-17 | Bảng nhỏ của hình có thêm hàng **Định dạng chữ** áp cho toàn bộ chữ trong hình: đậm, nghiêng, gạch chân, màu chữ, giảm/tăng cỡ chữ (bước 2 px, từ 10 đến 32, mặc định 14) |
| NOTE-18 | Zoom trong khung: ba nút **Thu nhỏ**, **Về 100%**, **Phóng to** (bước 1,25 lần, từ 0,25 đến 2) chỉ tác động lên các hình bên trong khung, có cả khi xem và khi sửa; mức zoom không lưu vào note |
| NOTE-19 | Công cụ **Textbox**: ô chữ tự do (tối đa 100 ô, mỗi ô tối đa 200 ký tự, rộng 40–600) dùng làm nhãn hoặc chú thích; không có điểm nối; bấm nút để thêm ở giữa vùng nhìn, kéo để dời, kéo điểm giữa cạnh phải để đổi rộng, bấm đúp để gõ, `Delete`, `Ctrl+D` như hình |
| NOTE-20 | Bảng nhỏ của textbox: đậm (bật/tắt), nghiêng, gạch chân, màu chữ, giảm/tăng cỡ chữ (10–32, bước 2), màu nền ô (6 màu hoặc không màu), nhân bản, xóa |
| NOTE-21 | Dòng note trên cây: tên tối đa 2 dòng, ngày giờ cập nhật (`dd/MM/yyyy HH:mm`) ở dòng dưới; dòng folder hiện số note nằm trực tiếp. Nút **Folder mới**, **Note mới** chỉ có icon, cùng hàng với nhóm **Sắp xếp**, tạo trong folder đang chọn |

---

## 4. Người dùng và phân quyền — Đã làm (local)

### 4.1. Level

| Level | Quản lý user | Trong phạm vi được gán |
|---|---|---|
| Superadmin | Toàn bộ | Thấy và làm mọi thứ, không cần gán; chỉ Superadmin tạo, xóa Space |
| Admin | Không | Như User, thêm: thêm, xóa, chuyển Project trong Space được gán |
| User | Không | Xem, thêm, sửa, xóa từ Epic trở xuống; sửa thông tin Project |
| Viewer | Không | Chỉ xem; không check-in, không tạo việc lặp lại |

### 4.2. Quy tắc

| Mã | Quy tắc |
|---|---|
| USR-01 | Không tự đăng ký; chỉ Superadmin tạo, sửa, khóa, xóa user, đặt level và cấp lại mật khẩu |
| USR-02 | Không tự đổi level, tự khóa hay tự xóa mình; luôn còn ít nhất một Superadmin đang hoạt động |
| USR-03 | User mới mặc định Viewer, chưa được gán gì, chưa có mật khẩu dùng được |
| USR-04 | Một user được gán nhiều Space và/hoặc Project. Gán Space gồm cả Project thêm sau này |
| USR-05 | Gán Project thì chỉ thấy Project đó; Space chứa nó là khung (tên, key), chỉ đọc, không lộ mô tả, Assignee |
| USR-06 | Mọi quyền được kiểm ở server; giao diện chỉ ẩn hoặc khóa thao tác. Mặc định từ chối |
| USR-07 | Chuyển mục cần quyền ghi ở cả cha cũ và cha mới |
| USR-08 | Cấp lại mật khẩu: tạo ngẫu nhiên 8 ký tự và chép vào clipboard, hoặc gõ tay (tối thiểu 8) |
| USR-09 | Khóa hoặc cấp lại mật khẩu thu hồi phiên; đổi quyền có hiệu lực ở request kế tiếp |
| USR-10 | Quản lý user là màn hình trong Cài đặt, ba tab, mỗi tab Lưu riêng |
| USR-11 | Xóa user xóa luôn check-in, việc lặp lại, feedback, bản vẽ mindmap, note và folder note của user đó; không hoàn tác |
| USR-12 | Superadmin bật, tắt từng chức năng cho user: Dự án, Free mindmap, Notes, Báo cáo, Cài đặt (tab Phân quyền). Mặc định bật cả năm; Superadmin luôn đủ. Tắt không xóa dữ liệu. Người không còn chức năng nào thấy màn "Chưa được cấp chức năng nào" |
| USR-13 | Server từ chối (403) API của chức năng đã tắt từ request kế tiếp; menu cập nhật khi tải lại. Đọc danh sách công việc cần Dự án hoặc Báo cáo, ghi cần Dự án; tắt Dự án thì báo cáo không còn liên kết sang Dự án. Bật Cài đặt không mở Người dùng, Ngày lễ |

Hạn chế đã biết: key Space, Project duy nhất toàn hệ thống, nên báo key đã được dùng cho biết có key trùng ở phần
không thấy được. Chưa có: nhóm user, quyền theo từng hành động, quyền từ Epic trở xuống, màn hình xem nhật ký.

Chi tiết: [thiết kế](../docs/superpowers/specs/2026-12-05-quan-ly-user-phan-quyen-design.md).

---

## 5. Chức năng nền tảng khác — Tương lai

| Chức năng | Mô tả | Lưu ý |
|---|---|---|
| Quản trị người dùng | Tạo, khóa, đặt level, gán Space và Project | Đã làm trên local (mục 4) |
| Xác thực | Đăng nhập, đăng xuất, đổi mật khẩu | Đã làm trên local (mục 3.10); không dùng Supabase Auth |
| SSO | Cấp đăng nhập cho các ứng dụng cá nhân khác | Rủi ro cao; cân nhắc tách dịch vụ riêng, dùng thư viện đã kiểm chứng |
| Nhập, xuất dữ liệu | Nhập và xuất dữ liệu dự án | Định dạng chưa chốt |
| Quiz | Chức năng làm quiz | Cần BRD riêng |
| Báo cáo | Tổng hợp, biểu đồ ngoài báo cáo check-in (3.15) | Cần BRD riêng |
| Ứng dụng Android | Một phần chức năng của web | Sau khi web hoàn chỉnh |

Các ràng buộc ở mục 2 áp dụng cho mọi chức năng trên.
