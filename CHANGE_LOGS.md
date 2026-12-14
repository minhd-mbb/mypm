# CHANGE LOGS

Nhật ký thay đổi theo ngày, mới nhất ở trên. Mỗi yêu cầu làm thay đổi mã, schema, cấu hình hoặc
tài liệu thì thêm gạch đầu dòng ngắn; không sửa hay xóa dòng cũ.

## 2026-12-14

- Thiết kế Free mindmap và tạo node tức thì trên Mindmap, chờ duyệt: `docs/superpowers/specs/2026-12-14-free-mindmap-design.md`.
- Chủ dự án duyệt thiết kế trên; viết kế hoạch thực hiện: `docs/superpowers/plans/2026-12-14-free-mindmap.md`.
- Thiết kế báo cáo Hạn công việc (10 tiêu chí, ngưỡng 1 tuần), chờ duyệt: `docs/superpowers/specs/2026-12-14-due-report-design.md`.
- Trang **Hạn công việc** (`/reports/due`) và hai tab trong Báo cáo; menu Báo cáo nay mở trang này trước. Không đổi API, database (REQ-20261214-01).
- Mindmap công việc: bấm **+** hiện node ngay với ô tên mở sẵn, lưu sau 15 giây không thao tác; API nhận thay đổi `create` (REQ-20261214-02).
- **Free mindmap** (`/mindmaps`): bản vẽ tự do của từng người, ghi chú, màu, tự lưu 15 giây, khung vẽ dùng chung với Mindmap công việc. Migration `0018_mindmaps`: **chạy `db:migrate` trên Supabase trước khi push** (REQ-20261214-03).


## 2026-12-13

- Tokyo Night sáng hơn (nền `#24283b`) để không lẫn với theme Tối (REQ-20261212-07).
- Ngày không bắt buộc: mục mới để trống hai ngày, mục cha tính từ các ngày đang có; Gantt có huy hiệu tròn, bấm dòng trống tạo ngày kết thúc, kéo huy hiệu tạo ngày còn thiếu. Migration `0013_optional_dates`: **chạy `db:migrate` trên Supabase trước khi push** (REQ-20261212-08).
- Nút lọc trạng thái, Urgent thành 3 chế độ: lọc có, loại trừ, bỏ (REQ-20261212-09).
- Thứ tự chuyển sang Rank (thứ tự tạo, lưu ở `sort_order`); bỏ xếp theo ngày, thứ tự lưu trên trình duyệt và nút Đặt lại thứ tự (REQ-20261212-10).
- Danh sách sort được theo cột, trong từng nhóm cùng cha, nhớ trên trình duyệt, không đổi Rank (REQ-20261212-11).
- Ô ngày hẹp canh trái thay vì cắt đầu chữ (`shared/styles/index.css`).
- Nút **Xuất Excel** ở Danh sách và Gantt (Gantt kèm cột thời gian tô màu); thêm thư viện `write-excel-file`, chỉ tải khi bấm (REQ-20261213-01).
- View **Kanban** (`/projects/kanban`): kéo thả card đổi trạng thái, đổi Rank trong cột (REQ-20261213-02).
- View **Excel** (`/projects/excel`): sửa trực tiếp trên bảng, bản nháp, Save hoặc tự lưu 60 giây, hỏi khi rời view (REQ-20261213-03).
- Kanban và Excel có đường dẫn phân cấp bấm được; bấm ngoài vùng lock thì lock chuyển theo (REQ-20261213-04).
- View Excel có chế độ toàn màn hình (REQ-20261213-05).
- Riêng Kanban, cây thư mục mở được tới Task để xem Subtask (REQ-20261213-06).
- View Excel: cột vừa khung và chữ co theo cửa sổ, kéo đổi độ rộng, sort như Danh sách (REQ-20261213-07).
- File xuất từ Gantt chia ngày hoặc tuần theo độ dài, đánh dấu cuối tuần, hôm nay, tô nền theo cấp (REQ-20261213-08).
- Xuất Excel hỏi xác nhận trước (REQ-20261213-09).
- **Cài đặt → Ngày lễ** (Superadmin) và API `/api/holidays`; file xuất Gantt đánh dấu ngày lễ. Migration 0014 thêm bảng `holidays`, cần `npm run db:migrate` trước khi phát hành (REQ-20261213-10).
- View **Lịch** đổi tên thành **Recurring**; thêm view **Calendar** hiện ngày kết thúc của node đang chọn và cấp dưới (REQ-20261213-11). Liên kết cũ `view=calendar` nay mở Calendar mới.
- Thêm dấu **Today** riêng từng người, view Today và cột Today ở Kanban. Migration 0015 thêm bảng `today_marks`, cần `npm run db:migrate` trước khi phát hành (REQ-20261213-12).
- Sửa build Cloudflare bị dừng: test đổi độ rộng cột ở view Excel ném lỗi `setPointerCapture` (jsdom không có) nên `vitest` trả lỗi dù mọi test đều qua.
- Module Dự án: nút ẩn, hiện cây thư mục trên màn hình rộng (REQ-20261213-13).
- Calendar: kéo thả badge hoặc hình tròn để đổi ngày kết thúc, có Hoàn tác (REQ-20261213-14).
- Thanh chọn view: màn hẹp hơn 1536px chỉ hiện chữ của view đang mở; thanh dưới trên điện thoại cuộn ngang.
- Nút thanh công cụ của mọi view cùng kiểu với nút lọc trạng thái (component `ToolbarButton`); "Mở đến" sáng theo cấp đang mở (REQ-20261213-15).
- Danh sách có **Folder mode**: xem một cấp, bấm dòng để đi vào, **Lên một cấp** để quay ra (REQ-20261213-16).
- Gantt: cột Tên tự vừa nội dung (tối đa nửa khung), nút khoanh nhánh thay mũi tên, bấm chỗ trống để đóng mở (REQ-20261213-17).
- Gantt: cột Tên rộng cố định, không co giãn theo node đang chọn; bấm đúp mép kéo để đặt vừa nội dung (REQ-20261213-18).
- Mọi nút dạng viên thuốc không viền, chữ IN HOA, icon bên phải; đổi Lucide sang Phosphor (`@phosphor-icons/react`), ghi quy định vào `AGENTS.md` (REQ-20261213-19).
- View Today: mỗi mục một card, kéo thả xếp ưu tiên riêng, mở cây cấp dưới và check-in trong card (REQ-20261213-20).
- Nút phóng to, thu nhỏ, về 100%, toàn màn hình trên avatar; kéo thả, Mindmap, bảng nổi chỉnh theo mức zoom (REQ-20261213-21).
- Theme Tokyo Night thành Pastel Brown (mocha); khung cột Today ở Kanban nền tối (REQ-20261213-22).
- Ô nhập ở bảng Chi tiết to hơn 50%; mô tả một dòng, tối đa 256 ký tự. **Migration 0016 cắt mô tả cũ**, cần sao lưu trước (REQ-20261213-23).
- Theo phản hồi: ô nhập trở về cỡ thường; ô chọn (kể cả Trạng thái) dạng viên thuốc như nút; Kanban bỏ nền tối khung ngoài cột Today, làm đậm khung chứa card (REQ-20261213-22, 23).
- Thiết kế (chờ duyệt): nút view chỉ còn icon, đường kẻ cây thư mục, cột khoanh riêng (`docs/superpowers/specs/2026-12-13-view-icons-tree-lines-design.md`).
- Nút chọn view chỉ còn icon, có tooltip hiện ngay (REQ-20261213-24).
- Cây bên trái, Danh sách, Gantt: đường chấm và dấu `+`/`−` (`TreeGuides`, thay `Toggle`); nút khoanh ở cột riêng (REQ-20261213-25).
- Nút chọn view: icon to hơn (20px), nét đậm, các nút cách nhau (REQ-20261213-24).
- Thiết kế (chờ duyệt): Dependency giữa các mục cùng cấp (`docs/superpowers/specs/2026-12-13-dependency-design.md`).
- Dependency: nút ở Danh sách, Gantt mở popup cây thư mục để nối hai mục cùng cấp; ngày mục sau tự theo mục trước, chặn In Progress/Done khi mục trước chưa xong, mũi tên Gantt, mục "Kết nối" ở Chi tiết (REQ-20261213-26). Migration `0017_item_predecessor`: **chạy `db:migrate` trên Supabase trước khi push**.
- Sửa Dependency sau review độc lập (REQ-20261213-26): lời từ chối không còn lộ tên mục người dùng không được xem; chặn kết nối hai cấp mâu thuẫn và chuyển cha tạo vòng; đổi kết nối trong một gói lưu được; Excel bị chặn thì giữ bản nháp; hiện lý do API từ chối; xếp hàng các lượt ghi có kết nối; đổi tên không còn đọc cả cây.
- Today: card rộng thêm 20%, ngày bắt đầu/kết thúc ở hai đầu ngoài card, số ngày làm việc còn lại, ô trạng thái gọn bằng nút Check-in, icon xem trong Danh sách; tooltip nút đổi view chuyển sang bên trái (REQ-20261213-27).
- View Today chia hai tab Today và Urgent, dùng chung card; `Tabs` nhận thêm `active` cho các tab chỉ khác query (REQ-20261213-27).

## 2026-12-12

- Báo cáo check-in: thêm cây thư mục bên trái để thống kê theo node (`?scope=`); chọn Epic thì hiện tới Subtask, chọn Project, Space hoặc tất cả thì tới Task (REQ-20261212-01).
- Báo cáo check-in: ô check-in trực tiếp là hình tròn không viền, ô chỉ cộng dồn hiện số trơn; thêm thiết kế và kế hoạch `2026-12-12-checkin-report-tree` (REQ-20261212-01).
- Khóa phạm vi trên cây thư mục: nút lock ở node, các màn (trừ Lịch) chỉ hiện từ node khóa, float message và badge cam ở thanh trạng thái; `VersionFooter` thêm `badge`, thêm token `--color-bg-lock` (REQ-20261212-02).
- Mindmap: bấm node mở cấp ngay dưới thay vì mở bảng chi tiết; thêm nút bút để mở chi tiết; nút "Mở đến" sáng theo cấp sâu nhất đang hiện (REQ-20261212-03).
- Float message trượt từ mép phải cả khi máy tắt hiệu ứng động (Windows "Animation effects"), trước đó bị tắt theo giảm chuyển động (REQ-20261212-04).
- Thêm theme Tokyo Night, Grey Paper; nút ở header xoay vòng 4 theme, Cài đặt chọn thẳng. Theme mới chỉ đè biến màu (REQ-20261212-05).
- Mindmap: bấm node mở hoặc đóng cấp dưới (thay "bấm lại không đóng"), chuyển động 400ms luôn chạy (REQ-20261212-06).

## 2026-12-05

- Thêm thiết kế (chờ duyệt) `docs/superpowers/specs/2026-12-05-float-message-frosted-design.md`: component float message, thuộc tính frosted blur, tài liệu component (đợt A).
- Chủ dự án duyệt thiết kế đợt A, giữ `FooterNotice` riêng cho xác nhận đã lưu; thêm kế hoạch `docs/superpowers/plans/2026-12-05-float-message-frosted.md`.
- Float message dùng chung: `shared/lib/floatMessage.ts`, `shared/ui/FloatMessages.tsx` (trên Radix Toast); token `status-warning`, `status-error` (REQ-20261205-02).
- Frosted blur: thuộc tính `frosted` cho `Dialog`, `Drawer`, float message; `shared/lib/frosted.ts` (REQ-20261205-01).
- Thông báo check-in, đổi thứ tự, xóa việc lặp lại, thêm nhanh ở Mindmap chuyển từ thanh trạng thái sang float message 5 giây (REQ-20261205-02).
- Thêm `docs/COMPONENTS.md`; `AGENTS.md` thêm quy tắc dùng float message; sửa `UI-DESIGN.md`, BRD THEM-09 (REQ-20261205-02).
- Nút Đặt lại thứ tự (dùng chung cho Danh sách, Gantt, Mindmap) báo float message “Đã đặt lại thứ tự” sau khi đồng ý (REQ-20261205-02).
- Thêm thiết kế (chờ duyệt) đợt B `docs/superpowers/specs/2026-12-05-dang-nhap-doi-mat-khau-design.md` và đợt C `docs/superpowers/specs/2026-12-05-quan-ly-user-phan-quyen-design.md`.
- Máy phát triển: `npm install` để cài `@radix-ui/react-popover` đã khai báo từ trước nhưng chưa có trên máy; `package.json`, `package-lock.json` không đổi.
- Chủ dự án duyệt thiết kế đợt B, C; thêm kế hoạch `docs/superpowers/plans/2026-12-05-dang-nhap-doi-mat-khau.md`.
- Đăng nhập: ô lớn, con mắt trong ô, CAPTCHA tự vẽ bắt buộc ở server sau lần sai, thông báo lỗi mới kèm số lượt (REQ-20261205-03).
- Menu avatar thay nút đăng xuất; đổi mật khẩu 2 bước; phiên bị thu hồi thì buộc đăng nhập lại (REQ-20261205-05).
- Mật khẩu tối thiểu 8 (trước là 12). Migration `0010_captcha_revoke`: **chạy `db:migrate` trên Supabase trước khi push**; database dev cũng phải migrate thì mới đăng nhập được.
- Chủ dự án duyệt thiết kế đợt C; thêm kế hoạch `docs/superpowers/plans/2026-12-05-quan-ly-user-phan-quyen.md` (REQ-20261205-04).
- Phân quyền theo level và Space/Project được gán, kiểm ở server cho mọi đường đọc, ghi; migration `0011_users_grants`: **chạy `db:migrate` trên Supabase trước khi push** (REQ-20261205-04).
- API `/api/users` và màn hình Cài đặt → Người dùng (thông tin, phân quyền, cấp lại mật khẩu); component `Tabs` (REQ-20261205-04).
- Bốn view ẩn, khóa thao tác theo quyền; `PercentSlider` thêm `disabled`; người khác đăng nhập trên cùng trang thì bỏ thay đổi chưa gửi và tải lại (REQ-20261205-04).
- Cập nhật BRD mục 4, đặc tả đăng nhập, chính sách ghi, `docs/COMPONENTS.md`, `UI-DESIGN.md`, traceability.
- Review độc lập phần xác thực, phân quyền; `docs/DEPLOY_CLOUDFLARE.md` thêm cảnh báo khi quay về bản có trước phân quyền (REQ-20261205-04).
- Đăng nhập: username sai 5 lần trong 15 phút (mọi IP) thì địa chỉ mới cũng phải nhập CAPTCHA, chống dò từ nhiều địa chỉ; `server/auth/attempts.ts` (REQ-20261205-03).
- Bấm Đăng xuất thì hỏi xác nhận (trước đây chỉ hiện thoáng hộp “Đang đăng xuất”); `src/app/auth/useLogout.tsx` (REQ-20261205-05).
- Chủ dự án duyệt việc lặp lại gán theo Space/Project; thêm thiết kế và kế hoạch `2026-12-05-viec-lap-lai-gan-muc` (REQ-20261205-06).
- Việc lặp lại có ô **Gán cho**; Lịch chỉ hiện việc của mục đang chọn và cấp trên; xóa Space, Project xóa theo. Migration `0012_recurring_item`: **chạy `db:migrate` trên Supabase trước khi push** (REQ-20261205-06).
- Logo ở thanh module và favicon đổi sang ốc sên (`Snail`) trong hình tròn nền xanh; token `--color-bg-logo` (REQ-20261205-07).
- Danh sách, cột Check-In: mục chưa check dùng icon `Check`; icon đã check giữ nguyên (REQ-20261205-07).
- Logo và favicon đổi từ ốc sên sang `CircuitBoard`, vẫn trong hình tròn nền xanh (REQ-20261205-07).
- Cột Check-In: mục chưa check-in để trống, trỏ vào dòng hoặc focus mới hiện icon `Check`; cảm ứng luôn hiện; mục đã check-in giữ nguyên (REQ-20261205-07).
- Logo và favicon dùng ảnh `public/apps.png` thay cho `CircuitBoard`; bỏ `public/favicon.svg` và token `--color-bg-logo` không còn dùng (REQ-20261205-07).
- Thiết kế báo cáo check-in (module Báo cáo, bảng công việc × ngày và nhật ký), chờ duyệt (REQ-20261205-08).
- Thêm module Báo cáo với báo cáo check-in theo tuần, tháng; API đọc `GET /api/checkins/range` (không migration) (REQ-20261205-08).
- Báo cáo check-in: bảng dạng cây mở sẵn tới Task, cộng dồn cấp dưới, đường chấm nối cha con, viền và nền tương phản hơn (token `--color-border-contrast`) (REQ-20261205-08).

## 2026-12-02

- Thêm thiết kế ngắn `docs/superpowers/specs/2026-12-02-keo-tha-thu-tu-design.md`: thứ tự mặc định theo ngày bắt đầu, kéo thả đổi thứ tự dùng chung cho ba view, nút Đặt lại thứ tự (đợt B).
- Chủ dự án duyệt thiết kế đợt B; thêm kế hoạch `docs/superpowers/plans/2026-12-02-keo-tha-thu-tu.md` (REQ-20261202-01).
- Thứ tự mặc định của mọi view và thanh bên đổi từ thứ tự tạo sang ngày bắt đầu tăng dần; `domain/order.ts` (`orderTree`, `placeAmong`, `stepAmong`, `dropSlot`, `columnDrop`) (REQ-20261202-01).
- Store `mypm-projects-ui` thêm `order` (thứ tự tự xếp theo cha, kiểm khi đọc, tối đa 1.000 mã mỗi cha, 10.000 cha); không đổi `version` (REQ-20261202-01).
- Danh sách, Gantt: tay nắm kéo và phím mũi tên đổi thứ tự (`ReorderHandle`, `useReorder`); Mindmap: thả giữa các node cùng cha đổi thứ tự; nút `ResetOrderButton` ở ba view (REQ-20261202-01).
- Gantt: cột Tên thụt thêm 16px chừa chỗ cho tay nắm; lúc kéo thanh, thứ tự dòng đứng yên tới khi thả (REQ-20261202-01).
- Không có migration, không đổi API.
- Thêm thiết kế (chờ duyệt) `docs/superpowers/specs/2026-12-02-checkin-design.md`: check-in công việc, cột Check-In ở Danh sách, bảng `checkins` (đợt C).
- Chủ dự án duyệt thiết kế đợt C; thêm kế hoạch `docs/superpowers/plans/2026-12-02-checkin.md` (REQ-20261202-02).
- Thêm thiết kế (chờ duyệt) `docs/superpowers/specs/2026-12-02-viec-lap-lai-design.md`: công việc lặp lại trên Lịch, lưới tuần, đánh dấu từng lần (đợt D).
- Chủ dự án duyệt thiết kế đợt D; thêm kế hoạch `docs/superpowers/plans/2026-12-02-viec-lap-lai.md` (REQ-20261202-03).
- Migration `0008_recurring`: bảng `recurring_tasks` (luật lặp, trạng thái, ngày bắt đầu, kết thúc; xóa người dùng thì xóa theo) và `recurring_marks` (dấu đã làm theo việc và ngày; xóa việc thì xóa theo): cần `npm run db:migrate` trên Supabase **trước** khi push `main` (REQ-20261202-03).
- `domain/recurrence.ts`: luật lặp thuần (`occursOn`, `occurrencesBetween`, `nextOccurrences`, `defaultRule`, `ruleProblem`, `scheduleProblem`, `occurrenceState`, `isRecurringTask`), dùng chung cho web và API (REQ-20261202-03).
- API `/api/recurring`: đọc theo khoảng ngày (tối đa 62 ngày), tạo (gửi lại cùng mã không trùng), sửa, xóa, đánh dấu và bỏ đánh dấu một lần xuất hiện; chỉ thấy việc của chính người dùng; body tối đa 70 KB (REQ-20261202-03).
- Lịch: nút Thêm Công việc cạnh Hôm nay, badge viết tắt ở Lịch tháng (FullCalendar), dạng Tuần T-4 … T+10 (`RecurringWeek`), panel tạo, sửa, xóa và đánh dấu từng lần (`RecurringPanel`, `RecurrenceField`, `OccurrenceBadge`); `DateInput` thêm `allowEmpty` (REQ-20261202-03).
- Bộ lọc ở chú giải không lọc Lịch (như trước); mô tả "Lịch chưa hiện công việc" trong BRD, README, UI-DESIGN đã sửa (REQ-20261202-03).
- Migration `0007_checkins`: bảng `checkins` (mục, người dùng, giờ do database đặt, ghi chú tối đa 500 ký tự; xóa mục hoặc người dùng thì xóa theo): cần `npm run db:migrate` trên Supabase **trước** khi push `main` (REQ-20261202-02).
- API `/api/checkins`: `GET today`, `GET` lịch sử, `POST`, `DELETE` (`server/checkin/`); người dùng lấy từ phiên, `since` giới hạn 48 giờ, lịch sử tối đa 200 dòng (REQ-20261202-02).
- Danh sách: cột Check-In (`CheckInCell`), popup ghi chú (`CheckInPopup`), panel lịch sử (`CheckInHistory`); số lần hôm nay trong `store/checkins.ts`, tải khi mở, khi tab hiện lại, khi qua nửa đêm (REQ-20261202-02).
- Danh sách: bảng rộng tối thiểu 1020px (cảm ứng 1160px) để cột tên không hẹp đi khi thêm cột (REQ-20261202-02).
- Test database dọn bảng thêm `checkins`; `truncate` của test đăng nhập thêm `cascade` vì khóa ngoại từ `checkins` (REQ-20261202-02).
- Review độc lập bằng subagent cho cả đợt A–D (bốn reviewer: server và database, Project key và thứ tự, check-in, việc lặp lại); các sửa dưới đây là kết quả, mỗi mục có test viết trước.
- Kéo thả đổi thứ tự: thả con trỏ ngoài khung bảng (thanh công cụ, ngoài cửa sổ) bị hủy thay vì đưa mục lên đầu danh sách, vạch thả ẩn khi con trỏ ra ngoài; khung đánh dấu bằng `data-reorder-area` ở Danh sách và Gantt (REQ-20261202-01).
- Thêm `MindmapReorder.test.tsx` (thả node trong cột đổi thứ tự, lệch cột hoặc đúng chỗ cũ thì không đổi) và test focus ở tay nắm sau mũi tên xuống; React tự khôi phục focus nên không cần sửa mã (REQ-20261202-01).
- Check-in: đóng popup khi đang gửi mà gửi lỗi thì báo ở thanh trạng thái thay vì im lặng; dòng "n lần gần nhất / tổng" dùng số dòng đang hiện, không cố định 200 (REQ-20261202-02).
- Chốt: check-in chưa có khóa chống gửi lặp, chỉ ghi rủi ro vào `docs/DATA_WRITE_POLICY.md` (REQ-20261202-02).
- Server: mã việc lặp lại trùng tên thuộc tính của Object (`constructor`) không còn làm `GET /api/recurring` trả 500; đánh dấu đúng lúc việc bị xóa trả 409 thay vì lỗi khóa ngoại (REQ-20261202-03).
- Migration `0009_revoke_new_tables`: `REVOKE ALL` cho `anon`, `authenticated` trên `checkins`, `recurring_tasks`, `recurring_marks` và `checkins_id_seq` (không phụ thuộc quyền mặc định của 0003); cần `npm run db:migrate` trên Supabase **trước** khi push `main` (REQ-20261202-02, REQ-20261202-03).
- Việc lặp lại: lưu lại việc mới sau khi lần gửi trước đã ghi mà mất phản hồi giờ gửi tiếp phần vừa sửa (trước đó server trả bản cũ và chỉnh sửa mất mà vẫn báo thành công); store thêm `loadError` và `retry`; Lịch hiện thông báo lỗi tải kèm nút Thử lại; badge của ngày chưa tải dấu hiện trung tính ("chưa tải trạng thái") thay vì "bỏ lỡ"; lưới Tuần không báo "Chưa có công việc lặp lại" khi chưa tải xong hoặc tải lỗi (REQ-20261202-03).
- `occurrencesBetween` đếm theo số ngày nên không lặp vô hạn ở biên 9999-12-31 (REQ-20261202-03).
- Chốt: ngày kết thúc của việc lặp lại vẫn là một lần xuất hiện (khớp BRD REC-01 và mã); sửa spec cho khớp. UI-DESIGN sửa tên lớp thành `status-in_progress` (REQ-20261202-03).
- Chưa làm (mục Minor của review, để sau): `useReorder` thiếu bảo vệ khi mục biến mất giữa lúc kéo; chi phí `siblingsOf` theo bình phương số dòng; thứ tự cha có hơn 1.000 con mất sau khi tải lại; `DateInput allowEmpty` nhận chuỗi rỗng khi gõ dở ngày; ô số chu kỳ không để trống được và hiện lỗi hai lần; thao tác Save, Xóa chưa có trạng thái chờ đầy đủ; `onDates` gọi tải mỗi lần; lưới Tuần không tự đổi ngày qua nửa đêm; xem trước "Không còn lần tới nào" sai với chu kỳ dài hơn 5 năm; ngưỡng ẩn nhãn so với `min-w` 1020px của Danh sách.
- Treatment theo review giao diện (`.unslop-anything/visits/2026-12-02-1145-app.md`), mỗi mục có test viết trước.
- Danh sách: bảng rộng tối thiểu 940px (trước 1020px) và cột ngày 108px (trước 140px), Check-In 68px, Tiến độ 64px; ở laptop 1280px bảng vừa khung, hết thanh cuộn ngang, cột Công việc 201px (trước 192px, và có cuộn). Quy tắc ẩn nhãn cấp khi bảng hẹp hơn 1000px trước đây không bao giờ chạy vì bảng luôn ≥ 1020px, nay có hiệu lực: ở 1280px nhãn Space, Project, Epic ẩn để tên còn chỗ (REQ-20261202-02).
- Lịch: thay chú giải trạng thái (nút lọc mà Lịch bỏ qua) bằng chú giải riêng chỉ đọc `OccurrenceLegend` (Đã làm, Bỏ lỡ, Hôm nay, Chưa đến ngày); đổi nhãn tab từ "Lịch tháng" thành "Lịch" (REQ-20261202-03).
- Vòng focus: đổi vòng mờ 40% (khoảng 1,9:1) thành vòng đặc 2px `--color-border-focus` cách 1px bằng màu nền, ở 11 chỗ (nút, tab module, slider, nhóm chọn); `focusRing.test.ts` chặn quay lại vòng mờ.
- Không đổi hiệu năng Danh sách: đo trên bản build, nhưng ngăn xem của trình duyệt đang ẩn nên số đo bị kẹp, không đủ chứng cứ; để lại như một nghi vấn (mở hết cấp là 318 dòng, 954 ô nhập).

## 2026-12-01

- Máy phát triển: sửa `SUPABASE_CA_FILE` trong `.env.local` (file chứng chỉ không đọc được); `npm run db:check` kết nối Supabase đạt trên cả hai kết nối, chỉ đọc.
- Máy phát triển: tạo role `mypm`, database `mypm`, `mypm_test` trên PostgreSQL 18 local, thêm `LOCAL_DATABASE_URL`, `TEST_DATABASE_URL` vào `.env.local`, chạy migration và nạp dữ liệu mẫu (318 mục); `DB_TARGET` vẫn là `supabase`.
- Sửa lỗi: sửa mục lưu được tên trống. Bảng chi tiết khóa Save và báo dưới ô Tên; API `POST /api/changes` từ chối tên trống hoặc chỉ khoảng trắng; thêm quy tắc SAVE-08 vào BRD (REQ-20261201-01).
- Gộp bản production `4b001d9` (build 261130.2348, có cột % hoàn thành) vào nhánh sửa lỗi tên trống; database local chạy thêm migration `0005_item_progress` (REQ-20261201-01).
- Commit `c41999a` trên nhánh `fix/item-blank-name`; ghi mã commit vào `TRACEABILITY.md`.
- `AGENTS.md`: làm thẳng trên `main`, push là phát hành.
- Thêm thiết kế (chờ duyệt) `docs/superpowers/specs/2026-12-01-danh-sach-trang-thai-so-ngay-design.md`: thanh trượt %, sửa Số ngày, cột trạng thái ở Danh sách, thanh bên co giãn (REQ-20261201-02).
- Danh sách: % chỉnh bằng thanh trượt `PercentSlider` (thêm thư viện `@radix-ui/react-popover`), sửa được Số ngày, cột Trạng thái mới và đổi tên Chuyển trạng thái, gạch tên Done và Cancelled, tiêu đề viết hoa căn giữa, bảng vừa khung (REQ-20261201-02).
- Thanh bên module Dự án kéo được từ 160 đến 256px, nhớ độ rộng (REQ-20261201-02).
- Commit `4eec189` trên `main`; ghi mã commit vào `TRACEABILITY.md`.
- Danh sách: tiêu đề cột Chuyển trạng thái thành **Chuyển**; tiêu đề bảng và giá trị cột Trạng thái chữ 11px, tiêu đề không xuống dòng (REQ-20261201-02).
- Ô % chỉnh được có viền sẵn: trước đó trông như chữ nên không thấy thanh trượt; mục có con vẫn chỉ đọc (REQ-20261201-02).
- Commit `49da26d` trên `main`; ghi mã commit vào `TRACEABILITY.md`.
- Thêm thiết kế (chủ dự án duyệt) `docs/superpowers/specs/2026-12-01-bon-views-design.md` và kế hoạch `docs/superpowers/plans/2026-12-01-bon-views.md` (REQ-20261201-03).
- Danh sách: cột Bắt đầu, Kết thúc rộng hơn để thấy đủ năm; chỉ mục không có con mới in đậm trạng thái; hàng chú giải dùng chung kiểu của Gantt ở mọi view (REQ-20261201-03).
- Lịch tháng: tạm không hiện công việc, bỏ ô chọn cấp và kéo thả; để dành cho công việc lặp lại (REQ-20261201-03).
- Gantt: kéo được đường chia cột Tên (component mới `ResizeHandle`, thanh bên dùng chung); thanh tô dải theo % hoàn thành, bỏ viền, Urgent giữ viền hồng (REQ-20261201-03).
- Mindmap: **+** tạo ngay mục con, sửa tên trên node, tìm node, căn node, toàn màn hình (REQ-20261201-03).
- Commit `3ce09d9` trên `main`; ghi mã commit vào `TRACEABILITY.md`.
- Thêm thiết kế ngắn `docs/superpowers/specs/2026-12-01-so-ngay-can-giua-design.md` (REQ-20261201-04).
- Danh sách: Số ngày thêm thanh trượt 0–30 (vẫn gõ được tới 3650); cột ngày hẹp lại; căn giữa cột Chuyển, Bắt đầu, Kết thúc, Số ngày; nền hover cột Chuyển đậm hơn (REQ-20261201-04).
- Mindmap: tạo node bằng + thì đưa node mới vào giữa khung (REQ-20261201-04).
- Commit `e51fb27` trên `main`; ghi mã commit vào `TRACEABILITY.md`.
- Thêm thiết kế ngắn (chờ duyệt) `docs/superpowers/specs/2026-12-01-key-khung-assignee-design.md`: Project key 12 ký tự chữ và số, nút khoanh khung ở Danh sách, ô Assignee.
- Chủ dự án duyệt thiết kế; thêm kế hoạch `docs/superpowers/plans/2026-12-01-key-khung-assignee.md`.
- Project key nhận A–Z, 0–9, tối đa 12 ký tự (Space key không đổi); quy tắc đặt ở `domain/identity.ts` (REQ-20261201-05).
- Danh sách: mũi tên đầu tên đổi thành nút khoanh khung, không còn mở đóng nhánh; bấm dòng ngoài khung thì bỏ khung (REQ-20261201-06).
- Bảng chi tiết thêm ô Assignee, lưu bằng Save (REQ-20261201-07).
- Migration `0006_assignee_project_key`: cần `npm run db:migrate` trên Supabase **trước** khi push `main`.

## 2026-11-30

- Thêm thiết kế (chờ duyệt) `docs/superpowers/specs/2026-11-30-danh-sach-phan-tram-design.md`: cột % hoàn thành, ô ngày và % gọn, đường kẻ phần trống ở Danh sách (REQ-20261130-01).
- Chủ dự án duyệt thiết kế; thêm kế hoạch `docs/superpowers/plans/2026-11-30-danh-sach-phan-tram.md` (REQ-20261130-01).
- % hoàn thành: nhập ở mục cuối nhánh, liên kết hai chiều với trạng thái, mục cha tính trung bình theo số ngày (thay cách đếm mục Done) (REQ-20261130-01).
- Migration `0004_item_progress` thêm cột `items.progress`: cần `npm run db:migrate` (Supabase: chạy trước khi gộp vào `main`) (REQ-20261130-01).
- Danh sách: cột %, ô ngày và ô % gọn (viền hiện khi trỏ hoặc focus), cột Tiến độ chỉ còn thanh, đường kẻ ở phần trống; bảng chi tiết thêm ô % hoàn thành (REQ-20261130-01).
- `DurationInput` đổi thành `NumberInput` nhận `min`, `max` (REQ-20261130-01).
- Gộp `main` (có Feedback) vào nhánh; migration % đổi số thành `0005_item_progress`, giữ mốc thời gian cũ (thay tên `0004_item_progress` ở dòng trên) (REQ-20261130-01).
- Sửa sau review độc lập: đổi trạng thái cả nhánh không ghi % cho mục cha; mục toàn Cancelled mất con cuối không còn hiện % cũ (REQ-20261130-01).
- Lưu ý: database đã chạy migration % trước khi có `0004_feedback` sẽ bị bỏ qua migration Feedback; chạy `npm run db:rollback` rồi `npm run db:migrate` (mất % đã nhập trên database đó) (REQ-20261130-01).

## 2026-11-29

- `CLOUD_FLARE.md`: mật khẩu băm và kiểm tra trong Postgres bằng `pgcrypto`, không băm trong Worker; không cache dùng chung cho phản hồi cần đăng nhập.
- Thêm đặc tả đăng nhập `brd/mypm-auth-spec.md` (REQ-20261129-01).
- Sửa đặc tả sau review: theo stack hiện tại (Vite, Hono, Hyperdrive tắt bộ đệm); xác thực hoàn toàn trong MyPM; `/api/health` không trả gì khi chưa đăng nhập; bổ sung xử lý hết phiên, kiểm tra log, cách đếm lần thử, header bảo mật (REQ-20261129-01).
- Chủ dự án duyệt đặc tả đăng nhập; thêm kế hoạch phần chạy local `docs/superpowers/plans/2026-11-29-dang-nhap-local.md` (REQ-20261129-01).
- `AGENTS.md`: AI chủ động đề xuất subagent cho tác vụ phức tạp, vẫn cần đồng ý.
- Cột module chỉ còn icon, tooltip hiện ngay; logo `ClipboardCheck` và favicon `public/favicon.svg` (REQ-20261129-02).
- Bảng chi tiết: Save và Reset chuyển xuống đáy bên trái, Xóa bên phải (REQ-20261129-03).
- Đăng nhập chạy local: migration `0002_auth` (cần `npm run db:migrate`), API `/api/auth/*`, mọi route cần phiên, chống dò, `npm run user`, trang đăng nhập, nút đăng xuất (REQ-20261129-01).
- Hết phiên không làm mất thay đổi: hàng đợi tạm dừng, đăng nhập lại thì gửi tiếp (REQ-20261129-01).
- Log lỗi database chỉ còn mã và tên lỗi, vì thông báo cũ kèm câu lệnh và tham số (có thể lộ mật khẩu).
- Review độc lập phần đăng nhập: đăng nhập bị từ chối vì sai địa chỉ (403) nay báo đúng nguyên nhân thay vì lỗi kết nối (REQ-20261129-01).
- Trang đăng nhập: màn hình thấp không còn cắt mất đầu khung (REQ-20261129-01).
- Đăng xuất: chặn thao tác trong lúc gửi nốt và đăng xuất, để không mất thay đổi làm giữa chừng (REQ-20261129-01).
- Quay lại sau đăng nhập giữ cả phần sau dấu `#`; thêm test database: lỗi database lúc đăng nhập không đưa mật khẩu vào log (REQ-20261129-01).
- Commit `01665e2` trên nhánh `feat/auth-login`; ghi mã commit vào `TRACEABILITY.md`.
- Kết nối Supabase từ máy: bắt buộc TLS xác minh bằng `SUPABASE_CA_FILE`, lệnh ghi phải gõ xác nhận, cấm `--reset` và `rollback`; thêm `npm run db:check`; migration `0003_revoke_api_roles`; tài liệu `docs/DATABASE_SUPABASE.md` (REQ-20261129-04).
- Review kết nối Supabase: `db:seed` không `--reset` không còn xóa danh sách key đã bỏ; migration `0003` thu hồi cả quyền mặc định cho bảng tạo sau; `db:check` kiểm mọi bảng và sequence; tài liệu thêm bước kiểm lại sau migrate (REQ-20261129-04).
- `npm run db:check` trên Supabase (chỉ đọc): TLS xác minh trên cả hai kết nối; chưa có bảng của ứng dụng; log chưa đạt vì `auto_explain.log_min_duration = 10s`, thêm hướng dẫn chỉnh vào `docs/DATABASE_SUPABASE.md` (REQ-20261129-04).
- Sửa lỗi dùng Supabase: sau đăng nhập ứng dụng treo rồi báo `Không kết nối được`. Nguyên nhân: nhiều truy vấn gửi nối đuôi trên một kết nối qua pooler cổng 6543 bị treo; kết nối chạy nay đặt `max_pipeline: 1` (REQ-20261129-04).
- Chủ dự án chọn giữ lớp database hiện tại và nối qua Hyperdrive; viết thiết kế đưa lên Cloudflare `docs/superpowers/specs/2026-11-29-cloudflare-design.md`, chờ duyệt (REQ-20261129-05).
- Chạy được trên Cloudflare Workers: `server/worker.ts` nối qua Hyperdrive, header bảo mật (`dist/_headers`), `wrangler.example.jsonc`, lệnh `dev:worker`, `cf:config`, `deploy`, tài liệu `docs/DEPLOY_CLOUDFLARE.md`; chủ dự án bỏ phần đo CPU; chưa phát hành (REQ-20261129-05).
- Review phần Cloudflare: Wrangler tự đọc `.env.local` ở mọi lệnh, nay mọi lệnh kèm `--env-file wrangler.empty.env` (file rỗng); hướng dẫn deploy thêm kiểm header, 401, `Origin`, xóa biến chứa chuỗi kết nối, bỏ đường dẫn riêng; `.gitignore` thêm tên cấu hình Wrangler khác (REQ-20261129-05).
- Phát hành lần đầu lên Cloudflare (`npm run deploy` từ máy), đã đăng nhập và xóa mục trên bản thật; `docs/DEPLOY_CLOUDFLARE.md` thêm phát hành tự động từ GitHub, quy trình cho mỗi thay đổi; ghi `REQ-20261129-04`, `-05` là `Đã deploy` (mã commit `a0cf57f`).
- Bảng chi tiết: Save, Reset, Xóa cùng cỡ và kiểu, chỉ khác màu (thêm `Button` kiểu `neutral`); thanh trên và thanh dưới có nền xám nhạt, token `bar` (REQ-20261129-06).
- Commit `2314a0e` trên nhánh `feat/detail-panel-bars`; ghi mã commit vào `TRACEABILITY.md`.
- Phát hành tự động qua Cloudflare Workers Builds đã chạy thành công sau khi khai biến build `HYPERDRIVE_ID`; `REQ-20261129-06` chuyển `Đã deploy`.
- Viết thiết kế thêm Space từ thanh bên và thêm nhiều mục `docs/superpowers/specs/2026-11-29-them-space-them-nhieu-design.md`, chờ duyệt (REQ-20261129-07, -08).
- Thiết kế cập nhật: dấu `-` đếm số cấp; thêm thanh trạng thái và Save đóng bảng kèm thông báo (REQ-20261129-08, -09, -10).
- Thanh bên: `Tất cả` đổi thành MyPM, nút + thêm Space; API tạo được Space (REQ-20261129-07).
- Thêm nhiều mục bằng chữ cho Epic, Task, Subtask, có bảng phân tích; API `POST /api/items/batch` (REQ-20261129-08).
- Thanh trạng thái: phiên bản sang trái, `Saved` sang phải (REQ-20261129-09).
- Save ở bảng thêm, sửa đóng bảng và báo kết quả nhấp nháy ở thanh trạng thái (REQ-20261129-10).
- Review độc lập: mất phản hồi khi tạo không còn gây tạo trùng lúc thử lại; dòng dán có Tab báo lỗi thay vì lẫn vào tiêu đề; thêm một mục không còn xóa danh sách đang gõ ở Thêm nhiều (REQ-20261129-08).
- Commit `7ded9b9` trên nhánh `feat/bulk-create`; ghi mã commit vào `TRACEABILITY.md`.
- Feedback giai đoạn beta (tạm thời): link ở thanh trạng thái, popup lưu theo người dùng; bảng `auth_app.feedback`, migration `0004_feedback` (cần `npm run db:migrate` trước khi phát hành), API `/api/feedback` (REQ-20261129-11).

## 2026-11-28

- Đưa Superpowers thành quy trình bắt buộc khi code (trừ yêu cầu ghi "bỏ qua superpowers") trong `AGENTS.md`, quy trình và coding standard (REQ-20261128-21).
- Thêm React Testing Library, `user-event`, `jest-dom`, `jsdom`; cấu hình `vitest.config.ts`; test mẫu cho `Dialog` (REQ-20261128-21).
- Ghi quy tắc 6 trạng thái và cách tính vào `brd/BRD_projects_status.md`, chưa làm trong mã (REQ-20261128-22, -23).
- `TRACEABILITY.md`: các yêu cầu đã gộp vào `main` chuyển thành `Đã push`.
- Thêm `brd/BRD_myPM.md`: ghi chức năng hiện có và ý tưởng tương lai (super app, phân quyền theo Space, SSO, nhập xuất, quiz, báo cáo).
- Thêm `CHANGE_LOGS.md` và `TRACEABILITY.md`.
- Viết lại `AGENTS.md`, `QUY_TRINH_PHAT_TRIEN.md`, `CODING_STANDARD_AI.md`, `UI-DESIGN.md` riêng cho MyPM; bỏ nội dung của dự án khác (REQ-20261128-13).
- Cập nhật `brd/BRD_myPM.md` (tài liệu liên quan, yêu cầu phi chức năng) và `TRACEABILITY.md` (cột contract, test thông luồng, việc chờ làm REQ-20261128-14, -15).
- Thêm version stamp ở đáy ứng dụng, `version.json` và `npm run version:stamp` (REQ-20261128-16).
- Bổ sung quy tắc dựng sẵn, tái sử dụng component vào `AGENTS.md`, `UI-DESIGN.md`, `CODING_STANDARD_AI.md`, quy trình và BRD (REQ-20261128-17).
- Thêm khung nhiều module và router: URL `/projects/<view>`, `/settings/<mục>`; chuyển mã vào `src/app`, `src/shared`, `src/modules` (REQ-20261128-10). Thêm thư viện `react-router`, `@radix-ui/react-dialog`.
- Thêm component dùng chung `Button`, `Dialog`, `Drawer`, `EmptyState` và lớp token màu (REQ-20261128-20). Nút đặt lại dữ liệu chuyển sang Cài đặt → Dữ liệu.
- Kiểm tra tham số URL và dữ liệu localStorage, thêm CSP cho bản build (REQ-20261128-18).
- Mở rộng mục an toàn thông tin của `CODING_STANDARD_AI.md` theo OWASP Top 10:2025 (REQ-20261128-19).
- Chọn bộ icon `lucide-react` thay cho đề xuất Phosphor; ưu tiên Radix UI cho component (`UI-DESIGN.md`).
- Commit `23d6b25` trên nhánh `feat/module-router-and-docs`; ghi mã commit vào `TRACEABILITY.md`.
- Cập nhật `brd/BRD_projects_status.md`: Urgent tách thành cờ ưu tiên, In Progress màu pastel blue, con lẫn To Do và Pending cho cha In Progress (REQ-20261128-22, -23).
- Chốt Q3, Q6, Q7, Q9, Q10, Q11 thành quy tắc ST-09 đến ST-13 trong `brd/BRD_projects_status.md`; REQ-20261128-22, -23 chuyển `Đã phân tích`.
- Commit `01cebc0` trên nhánh `chore/superpowers-testing-status-brd`; ghi mã commit vào `TRACEABILITY.md`.
- Viết thiết kế trạng thái mới và cờ Urgent tại `docs/superpowers/specs/2026-11-28-trang-thai-va-urgent-design.md`, chờ duyệt (REQ-20261128-22, -23).
- Thiết kế trạng thái được duyệt; thêm kế hoạch `docs/superpowers/plans/2026-11-28-trang-thai-va-urgent.md` và tiêu chí nghiệm thu trong `TRACEABILITY.md`; đồng ý thêm `@radix-ui/react-toast` (REQ-20261128-22, -23).
- Làm Task 1–5 và phần lớn Task 6: 5 trạng thái, cờ Urgent, cách tính cha con, đổi cả nhánh và hoàn tác, Danh sách, chi tiết, Toast (thêm thư viện @radix-ui/react-toast). Dừng ở Task 6 vì bàn phím chưa tới được Toast khi bảng chi tiết đang mở (REQ-20261128-22, -23).
- Khi bảng chi tiết đang mở, hoàn tác hiện ở dải đáy bảng (`UndoBar`, F8 để tới) vì bàn phím không dùng được Toast ở ngoài; danh sách mục con dùng icon lửa (REQ-20261128-23).
- Gantt, Lịch, Mindmap dùng 5 trạng thái, token màu pastel và dấu Urgent; khung Gantt tính cả mục Cancelled (REQ-20261128-22).
- Cập nhật BRD (thêm ST-14 đến ST-16), `UI-DESIGN.md`, thiết kế, `TRACEABILITY.md`, `README.md` theo mã mới; stamp `261128.1501` (REQ-20261128-22, -23).
- Viết thiết kế Danh sách (dot trạng thái, tooltip, bấm dòng, cột TT) tại `docs/superpowers/specs/2026-11-28-danh-sach-dot-tt-design.md`, chờ duyệt; đồng ý thêm `@radix-ui/react-tooltip`; ghi quy tắc đã chốt cho ID và key (REQ-20261128-24, -25).
- Duyệt thiết kế Danh sách; chốt giữ mã URL hiện tại, ID số chỉ là cách nhận dạng thêm; thêm kế hoạch `docs/superpowers/plans/2026-11-28-danh-sach-dot-tt.md`, cập nhật BRD và traceability (REQ-20261128-24, -25).
- Danh sách: đổi trạng thái bằng nút dot với component `Tooltip` mới (thêm `@radix-ui/react-tooltip`), bấm chỗ trống để mở nhánh, cột "Công việc" và cột TT; thu cột ngày để tên còn đủ chỗ; stamp `261128.1556` (REQ-20261128-24).
- Viết thiết kế ID và key của object tại `docs/superpowers/specs/2026-11-28-id-va-key-design.md`, chờ duyệt (REQ-20261128-25).
- Duyệt thiết kế ID và key; thêm kế hoạch `docs/superpowers/plans/2026-11-28-id-va-key.md` và tiêu chí nghiệm thu (REQ-20261128-25).
- Thêm ID số (không hiển thị) và key cho mọi object; dữ liệu đang lưu được cấp khi nạp; chuyển cha cấp key mới; bảng chi tiết hiện key; BRD thêm mục 3.1.1; stamp `261128.1620` (REQ-20261128-25).
- Viết thiết kế chữ trạng thái, đổi màu To Do và Cancelled, Pending thành Hold tại `docs/superpowers/specs/2026-11-28-chu-trang-thai-hold-design.md`, chờ duyệt (REQ-20261128-26).
- Đổi Pending thành Hold, đổi màu To Do và Cancelled cho nhau; cột Trạng thái ở Danh sách dùng chữ T, P, D, C, H, chú giải gạch chân chữ; bỏ làm mờ chữ bị khóa ở mục cha (REQ-20261128-26).
- Stamp `261128.1636`; ghi nhận chữ To Do trên dòng Urgent (chế độ sáng) đạt 4,43:1, chờ quyết định.
- Đổi viền To Do (sáng) thành `#667080`; chữ trạng thái không in đậm (REQ-20261128-26).
- Bấm vào ô ngày là mở lịch, trong `shared/ui/DateInput.tsx` (REQ-20261128-27); stamp `261128.1640`.
- Cột Trạng thái ở Danh sách: chữ hiện tại và chữ đang trỏ vào có nền xám thay cho gạch dưới (REQ-20261128-26); stamp `261128.1659`.
- Viết thiết kế làm nổi nhánh đang mở ở Danh sách tại `docs/superpowers/specs/2026-11-28-khung-nhanh-dang-mo-design.md`, chờ duyệt (REQ-20261128-28).
- Danh sách: mở nhánh bằng nút mũi tên thì chỉ nhóm đó hiện thông tin từ cột Trạng thái và có khung màu nhấn; duyệt thiết kế, thêm kế hoạch; stamp `261128.1710` (REQ-20261128-28).
- Chốt Cloudflare host web và chạy API trên Workers; thêm tham chiếu `CLOUD_FLARE.md` (chủ dự án bổ sung) vào `AGENTS.md`, `CODING_STANDARD_AI.md`, quy trình; cập nhật BRD mục 2.
- Viết thiết kế cơ sở dữ liệu, API và đồng bộ tại `docs/superpowers/specs/2026-11-28-database-api-design.md`, chờ duyệt (REQ-20261128-11).
- Thêm giai đoạn 0 (đo thử CPU trên Cloudflare) vào thiết kế cơ sở dữ liệu, theo chủ dự án (REQ-20261128-11).
- Duyệt thiết kế cơ sở dữ liệu; thêm kế hoạch giai đoạn 0 `docs/superpowers/plans/2026-11-28-db-giai-doan-0-do-cpu.md` (REQ-20261128-11).
- Giai đoạn 0, Task 1: thêm Worker thử đo CPU trong `probe/` (sẽ xóa sau khi đo), thư viện `hono`, `postgres`, `wrangler`; bỏ qua `.dev.vars`, `.wrangler/` trong git; cho `src/test/setup.ts` chạy được ở môi trường node; stamp `261128.1946` (REQ-20261128-11).
- Triển khai Worker thử và đo: không nối được tới Supabase do chứng thư pooler thuộc CA riêng; ghi `docs/superpowers/specs/2026-11-28-ket-qua-do-cpu.md`; ghi thêm lý do lỗi (đã che chuỗi kết nối) vào log của Worker thử (REQ-20261128-11).
- Chốt dùng Hyperdrive (tắt bộ đệm) để nối Worker với Supabase; sửa Worker thử, `AGENTS.md`, BRD, thiết kế và kế hoạch (REQ-20261128-11).
- Gắn cấu hình Hyperdrive (do chủ dự án tạo) vào Worker thử; đã kiểm bộ đệm tắt, dùng kết nối trực tiếp (REQ-20261128-11).
- Đo qua Hyperdrive: không lỗi, nhưng đường đọc 318 dòng thường vượt 10 ms CPU; ghi kết quả (REQ-20261128-11).
- Chủ dự án chọn tải dữ liệu theo phạm vi; giữ `probe/` để đo lại, thêm `probe/README.md`; xóa log đo tạm trên máy (REQ-20261128-11).
- Chốt tải theo Project (B1) trong thiết kế; thêm vào `probe/` địa chỉ đọc theo Project, đọc đóng gói JSON tại database và `measure-chunk.mjs`, chưa triển khai (REQ-20261128-11).
- Đo lần 3: đường đọc đạt 10 ms CPU khi database đóng gói JSON; ghi kết quả (REQ-20261128-11).
- Chốt tải toàn bộ dữ liệu một lượt, database đóng gói JSON, kèm ngưỡng đo lại (REQ-20261128-11).
- Thêm kế hoạch giai đoạn 1 `docs/superpowers/plans/2026-11-28-db-giai-doan-1-local.md`, chờ duyệt (REQ-20261128-11).
- Giai đoạn 1, Task 1: thêm `drizzle-orm`, `drizzle-kit`, `zod`, `@hono/node-server`; `server/config.ts` (đọc và kiểm biến môi trường), `.env.example`, script tạo database local và `docs/DATABASE_LOCAL.md`; build kiểm kiểu cả `server/`; stamp `261128.2059` (REQ-20261128-11).
- Giai đoạn 1, Task 2: schema bảng `items`, migration `0000_init` kèm `.down.sql`, lệnh `db:migrate`, `db:rollback`, `db:seed`, `test:db`; Node chạy mã TypeScript qua `scripts/ts-resolve.mjs`; đã nạp 318 mục vào database local; stamp `261128.2115` (REQ-20261128-11).

## 2026-11-27

- Khởi tạo dự án React + TypeScript + Vite + Tailwind (commit `aee9889`).
- Thêm dữ liệu giả lập và quy tắc cộng dồn ngày, trạng thái (`src/domain/`).
- Thêm bốn view: Danh sách, Lịch tháng, Gantt, Mindmap (`src/views/`).
- Thêm thanh chọn phạm vi, bảng chi tiết, chế độ sáng tối, bố cục điện thoại (`src/App.tsx`, `src/components/`).
- Thêm cấu hình hai database (`.env.example`, một biến `DB_TARGET`), `docs/DATABASE_LOCAL.md`, schema và migration `items`, lệnh nạp dữ liệu mẫu (REQ-20261128-11).
- Thêm API Hono (`/api/health`, `/api/items`, `/api/changes`) trong `server/`; thêm thư viện `hono`, `@hono/node-server`, `drizzle-orm`, `drizzle-kit`, `postgres`, `zod`, `wrangler` (REQ-20261128-11).
- Giao diện đọc, ghi qua API thay cho localStorage: hàng đợi tự lưu 5 giây (tối đa 30 giây), nút Save cho tên và mô tả, thanh trạng thái lưu, màn hình lỗi tải; bỏ nút đặt lại dữ liệu; `npm run dev` chạy cả web và API (REQ-20261128-11).
- Thêm `docs/DATA_WRITE_POLICY.md`; cập nhật `AGENTS.md` (sang giai đoạn 2), BRD (mục 3.8), `README.md`, `UI-DESIGN.md`, `TRACEABILITY.md` (REQ-20261128-11).
- Xóa dòng tên và giờ dán nhầm trong `CLOUD_FLARE.md` trước khi đưa lên repo công khai.
- Commit `de037fb` trên nhánh `feat/status-and-urgent`; ghi mã commit vào `TRACEABILITY.md`.
- Push chưa thành công (tài khoản không có quyền ghi): REQ-20261128-22 đến -28 ghi `Đã commit` cho tới khi push được.
- Lọc theo trạng thái và Urgent bằng badge ở chú giải, nút Bỏ lọc, cấp cha làm mờ; Mindmap thêm chú giải (REQ-20261128-29).
- Thanh trạng thái: tên database chuyển sang cạnh số phiên bản (REQ-20261128-30).
- Viết thiết kế sửa ngày, số ngày mục cha tại `docs/superpowers/specs/2026-11-28-ngay-muc-cha-design.md`, chờ duyệt (REQ-20261128-31).
- Mục cha đổi được ngày bắt đầu, kết thúc, số ngày: cấp dưới co giãn theo tỷ lệ, có Hoàn tác; thêm ô Số ngày; kéo mép được mọi thanh Gantt và sự kiện Lịch (REQ-20261128-31).
- Ô ngày gõ tay chỉ lưu khi Enter hoặc rời ô, để giá trị gõ dở không co giãn nhánh (REQ-20261128-31).
- Lọc không còn tự mở nhánh, giữ nhóm đang làm nổi; mục khớp đã Done, Cancelled hiện rõ (REQ-20261128-29).
- Trình duyệt nhớ view, phạm vi, đóng mở các view và thanh bên; thanh bên mặc định mở đến Project (REQ-20261128-32).
- Mục Done hiện chữ và thanh như bình thường ở mọi view; chỉ Cancelled còn làm mờ (REQ-20261128-22).
- Thêm mục bằng nút + ở Danh sách, Gantt, Mindmap; bảng thêm mới; API `POST /api/items` (REQ-20261128-33).
- Xóa mục cùng cấp dưới: Subtask hoàn tác 10 giây, cấp cao hơn xác nhận; migration `retired_codes` nhớ key đã xóa, cần chạy `npm run db:migrate` (REQ-20261128-34).
- Commit `6677ff2` trên nhánh `feat/status-filter`; ghi mã commit vào `TRACEABILITY.md`.
