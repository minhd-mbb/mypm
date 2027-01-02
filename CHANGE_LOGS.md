# CHANGE LOGS

Nhật ký thay đổi theo ngày, mới nhất ở trên. Mỗi yêu cầu làm thay đổi mã, schema, cấu hình hoặc
tài liệu thì thêm gạch đầu dòng ngắn; không sửa hay xóa dòng cũ.

## 2027-01-01

- **UI/UX Modernization, đợt audit** (chỉ tài liệu, không đổi mã): thêm [docs/ui-ux/UI_UX_AUDIT.md](docs/ui-ux/UI_UX_AUDIT.md), [docs/ui-ux/COMPONENT_INVENTORY.md](docs/ui-ux/COMPONENT_INVENTORY.md) và ảnh bằng chứng (dữ liệu giả) trong `docs/ui-ux/screenshots/`. Lộ trình đang chờ chủ dự án duyệt.
- **UI/UX Modernization, triển khai Batch 0–6** (REQ-20270101-01, REQ-20270101-02; [kế hoạch](docs/superpowers/plans/2027-01-01-uiux-modernization.md)). Bản mobile (Batch 7) chưa làm, chờ duyệt riêng.
- Đúng và rõ: Cài đặt → Dữ liệu chỉ hiện lệnh seed khi database là local; Lịch có icon trạng thái (không chỉ bằng màu); Recurring ở MyPM nói rõ việc gán Project nằm ở đâu; Gantt mở chi tiết bằng cả Enter và Space; màn đăng nhập không còn chữ "Saved"; Excel cắt chữ dài bằng "…" và cột Công việc rộng hơn.
- Tiếp cận: liên kết "Bỏ qua tới nội dung", mỗi màn một `h1`, `title` đổi sang `Tooltip` (hiện cả khi focus bằng bàn phím); viền ô nhập đậm hơn, thêm token `--color-input` cho cả bốn theme; màu xám viết cứng đổi sang token.
- Bố cục: Danh sách nới cột Công việc (169 → 221px ở 1280px); Notes giữ chữ tối đa 48rem trên màn rộng, biểu đồ và bảng vẫn rộng hết; bảng tạo mới ghim nút Save ở đáy; Mô tả tự xuống dòng khi hiển thị (dữ liệu vẫn một dòng).
- Đánh bóng: logo ứng dụng ở màn đăng nhập; nút trên thanh Lịch cùng kiểu viên thuốc, chữ hoa; Kanban ghi cấp của thẻ; Báo cáo tách nhóm tab; các trang Cài đặt canh giữa; nền trang (Sáng) và viền (Tối) rõ hơn.
- **Notes một thanh bên** (REQ-20270101-03, NOTE-04, NOTE-21; [thiết kế](docs/superpowers/specs/2027-01-01-notes-mot-thanh-ben-design.md)): gộp cây folder và danh sách note; folder đóng sẵn, note chỉ tải khi mở folder (không đổi API); đường dẫn lên header
- Notes: trình soạn thành trang giấy canh giữa, thanh định dạng chia nhóm; thêm lớp `ui-field`, `ui-focus-ring`, `ui-reading-content`, `ui-truncate` theo `styles/uiux-additions.css` và token `--ui-field-border-hover` cho 4 theme; `ModuleFrame` thêm `sidebarSize`
- **Rà soát giao diện bằng unslop-anything** (chỉ tài liệu, không đổi mã): báo cáo và đề xuất ở [.unslop-anything/visits/2027-01-01-0912-app.md](.unslop-anything/visits/2027-01-01-0912-app.md), 17/24; việc nặng nhất là tên công việc bị cắt ở zoom 200%.
- **Sửa kết quả rà soát** (REQ-20270101-04): tên công việc ở Hôm nay, Gantt, Lịch tháng đọc được khi khung hẹp; Mindmap không tự thu dưới 85% (trừ cây quá lớn); Lặp lại ở MyPM có nút mở Project đang có việc; thanh công cụ Danh sách, Gantt, Lịch thành một hàng khi màn thấp. Nới quy tắc `title` trong `guardrails.test` cho `node.name`, `child.name` (chữ bị cắt). Định dạng ngày chưa sửa, chờ bàn.
- Định dạng ngày: chủ dự án chốt để nguyên ô ngày của trình duyệt (máy đang hiện dd/mm/yyyy), không sửa `DateInput`.
- Rà soát theo bốn skill giao diện và ba bản mẫu thiết kế lại (`docs/ui-ux/redesign/`); chờ chủ dự án chọn hướng, chưa sửa mã.
- Prototype bấm được cho hướng B và C (`docs/ui-ux/redesign/2027-01-01-prototype-b-c.html`, dữ liệu giả, bỏ đi sau khi chọn).
- Chủ dự án chọn hướng C, bỏ nút viên thuốc: viết thiết kế "Bàn làm việc" cho mọi màn (`docs/superpowers/specs/2027-01-01-ban-lam-viec-design.md`, REQ-20270101-05), chờ duyệt; chưa sửa mã.
- Duyệt thiết kế, giữ cột Chuyển (T P D C H) ở Danh sách, đổi nhãn sang tiếng Việt; viết kế hoạch đợt 1 (`docs/superpowers/plans/2027-01-01-ban-lam-viec-dot-1.md`). REQ-20270101-05.
- **Bàn làm việc đợt 1** (REQ-20270101-05, UIX-02, UIX-06, UIX-07): nút bo 8px chữ thường thay dạng viên thuốc, bỏ biến thể `neutral`; thêm `ToolbarTrack` cho Mở đến và zoom Gantt; trạng thái thành chip bo 6px; tên view ở đầu trang là tab chữ; nhãn Hôm nay, Gấp, Lịch, Lặp lại, Lưu, Hoàn lại, Người phụ trách. Không đổi cách dùng, API, database.
- **Bàn làm việc đợt 2** (REQ-20270101-05, UIX-08, UIX-09): chi tiết, thêm mới, lịch sử check-in, việc lặp lại, node mindmap ghim bên phải khi vùng đủ rộng (`shared/ui/SidePanel.tsx`), hỏi lưu khi bấm sang chỗ khác; Danh sách ẩn bớt cột khi hẹp; Chi tiết có dòng Check-in và số ngày còn lại.
- **Bàn làm việc đợt 3** (TDY-02, 04, 05, 06, 08): Hôm nay thành bảng với sáu bộ lọc; quy tắc hạn chuyển sang `modules/projects/domain/dueRules.ts` để Hôm nay và Báo cáo ra cùng con số.
- **Bàn làm việc đợt 4** (NAV-04, NAV-05, KAN-06, CAL-02): nút Thêm ở đầu trang, số việc đang mở ở cây, Kanban thu cột trống, Lịch phẳng có hàng công cụ riêng; số ngày ngoài tháng đủ tương phản.
- **Bàn làm việc đợt 5** (UIX-10, DUE-04): Báo cáo dùng tab chữ và bảng; Người dùng, Ngày lễ thành bảng; Giao diện chọn theme bằng rãnh; dòng đang xem đổi sang nền nhạt có vạch bên trái cho đủ tương phản ở bốn theme.

## 2026-12-30

- **Phân quyền chức năng** (REQ-20261230-01, BRD USR-12, USR-13): tab Phân quyền thêm 5 ô chức năng (Dự án, Free mindmap, Notes, Báo cáo, Cài đặt), mặc định bật cả; server trả 403 cho API của chức năng đã tắt (`server/auth/modules.ts`), giao diện ẩn menu, địa chỉ và liên kết.
- **Schema:** thêm cột `auth_app.users.blocked_modules` (migration `0020_user_modules`). Phải migrate Supabase **trước** khi push, không thì mọi phiên đăng nhập lỗi.
- **Notes** (REQ-20261230-02, NOTE-21): dòng note hiện ngày giờ cập nhật; **Folder mới**, **Note mới** thành nút icon cùng dòng đường dẫn; thêm chữ **Sắp xếp**. `ToolbarButton` không có chữ thì nút tròn.
- Review độc lập, đã sửa (REQ-20261230-01): chức năng bị tắt khi trang đang mở thì Notes, Free mindmap, check-in, việc lặp lại, Today hiện đúng lời server thay vì "kiểm tra kết nối"; đăng xuất không còn kẹt ở note hay bản vẽ không gửi được (hỏi bỏ nội dung). Thêm test buộc mọi đường API mới phải khai chức năng hoặc để mở có chủ ý.

## 2026-12-16

- Cùng lỗi trên ở các test khác đọc thông báo đang hiện (`DetailSave`, `RecurringPanel`, `Feedback`, `NoteEditor`, `UsersScreens`, `SheetView`): thêm `src/test/notices.ts` (`recordNotices`) ghi mọi thông báo đã hiện, cả `SpaceAndBulk` cũng dùng. Đã kiểm bằng cách tạm đặt `NOTICE_MS = 0`.
- Sửa test **chập chờn khi chạy cả bộ** `npm test` (lệnh build của Cloudflare) ở `SpaceAndBulk.test.tsx`, nhóm "báo kết quả khi thêm": đóng bảng mất khoảng 3,1 giây, quá `NOTICE_MS` (3 giây) nên thông báo đã tự ẩn trước khi test đọc. Test giờ ghi lại mọi thông báo đã hiện và so đúng danh sách; không đổi mã ứng dụng.
- Notes: sửa lỗi **mất chữ đang gõ trong biểu đồ** (chữ trong hình, textbox, nhãn đường nối) khi bấm `Ctrl+S`, đóng hoặc tải lại trang, lùi trang: ô gõ ghi chữ trước khi note được lưu (`components/diagram/TextEdit.tsx`, REQ-20261216-01).

## 2026-12-15

- Sửa lỗi build Cloudflare (lệnh build là `npm test`): vitest báo "unhandled error: document is not defined" vì test tạo editor TipTap không hủy, timer của ProseMirror chạy sau khi jsdom đã dỡ (`moveBlock.test.ts`, `diagramNode.test.ts`). Mọi editor tạo trong test giờ được `destroy()` sau mỗi test; kết quả 2384 test đều qua, chỉ riêng lỗi chưa xử lý làm lệnh thoát khác 0.
- Notes, **biểu đồ vòng 5** (REQ-20261215-04, BRD NOTE-15, NOTE-18…20): (1) bỏ kéo-thả khung, thay bằng hai nút **Di chuyển lên/xuống** dời từng dòng (khóa ở đầu note và khi chỉ còn dòng trống cuối, `Alt`+`↑`/`↓` giữ nguyên); (2) ba nút **Thu nhỏ / Về 100% / Phóng to** chỉ zoom các hình trong khung (0,25–2, không lưu); (3) công cụ **Textbox**: ô chữ tự do có bảng nhỏ (đậm, nghiêng, gạch chân, màu chữ, cỡ chữ, màu nền ô, nhân bản, xóa).
- Biểu đồ: dữ liệu thêm mảng tùy chọn `texts` (vắng khi rỗng; API kiểm chung `parseDiagram`; không migration); bản web cũ không lưu được biểu đồ có textbox.
- Review độc lập vòng 4 và sửa: dời khung xuống làm ProseMirror dựng lại khung (mất chế độ sửa, toàn màn hình, focus): cất trạng thái theo đối tượng dữ liệu của khối (`keptState` trong `moveBlock.ts`) rồi khôi phục; dời qua dòng trống cuối sinh thêm dòng trống: nút Xuống khóa khi chỉ còn dòng trống cuối (`canMove`); chọn lại đúng màu đang có không còn tạo bước hoàn tác rỗng; nút Màu nền khung, Màu chữ dùng Tooltip thay `title`; nút cỡ chữ dùng icon Phosphor `TextAa` (+/−) thay chữ "A−/A+"; thêm test các thao tác giữ định dạng chữ của hình.
- Biểu đồ, giới hạn đã biết (từ review): màu chữ vài màu (nhất là khi khung có màu nền) chưa đạt tương phản 4,5:1 vì dùng token `--color-mind-*-border`; thanh nổi hai hàng của hình có thể bị cắt khi hình sát mép trên vùng vẽ; nối cạnh dưới với cạnh trên của hai hình thẳng cột vẫn là đường thẳng đi xuyên hình; trong khung, nút zoom trùng nhãn với nút zoom toàn app (khác nhau nhờ nhóm "Biểu đồ").
- Notes, **cập nhật biểu đồ** (REQ-20261215-03, BRD NOTE-14…17): khung viền đường kẻ mờ nét đứt, mặc định không màu nền, nút **Màu nền khung**; nút **Di chuyển biểu đồ** cạnh **Sửa biểu đồ** (kéo hoặc `Alt`+`↑`/`↓`, một bước hoàn tác, `moveBlock.ts`); đường nối đổi sang Bézier (`linkPath.ts`), đường rời vẫn thẳng; hàng **Định dạng chữ** (đậm, nghiêng, gạch chân, màu chữ, cỡ 10–32 bước 2) trong bảng nhỏ của hình.
- Biểu đồ: dữ liệu thêm trường tùy chọn `bg` (biểu đồ) và `bold`, `italic`, `underline`, `ink`, `size` (hình); biểu đồ cũ vẫn mở được, nhưng bản web cũ (trước thay đổi này) không lưu được biểu đồ có các trường mới vì kiểm chặt. API `server/notes` dùng chung `parseDiagram` nên không cần migration.
- Biểu đồ: vùng vẽ React Flow đặt nền trong suốt (`--xy-background-color`) để thấy nền khung; theme Tokyo và Grey Paper trước đây tô nền trang đè lên.
- Biểu đồ, giới hạn đã biết: kéo nút di chuyển không tự cuộn trang khi note dài hơn màn hình (dùng `Alt`+`↑`/`↓` thay thế).
- Notes: **biểu đồ trong nội dung note** (REQ-20261215-02, BRD NOTE-09…13): nút **Chèn biểu đồ**; 6 hình, đường nối có 4 kiểu đầu, đường thẳng rời, đổi cỡ bằng điểm kéo, màu viền và nền, nhân bản, bảng nhỏ cho từng đối tượng, phím tắt, toàn màn hình riêng. Dữ liệu là khối `diagram` trong JSON của note (không đổi bảng, không migration), server kiểm chặt từng hình và đường nối (`domain/content.ts`); dùng lại React Flow đã có.
- Biểu đồ: bản web cũ (chưa có khối `diagram`) không mở được note có biểu đồ; trước khi push, đừng tạo note biểu đồ từ localhost đang nối Supabase.
- Biểu đồ và CSS zoom: không bù zoom ngược cho React Flow. Chrome 156 đã quy đổi toạ độ theo zoom; bù thêm làm điểm nối lệch 29 px ở 125% (đo bằng DOM: 0 px khi không bù). Điều đã đo ở 90%, 100%, 125%.
- Review độc lập biểu đồ và sửa: sửa khi đang toàn màn hình ghi chiều cao màn hình vào dữ liệu (quá 1.200 thì note không lưu được); bấm ra ngoài lần đầu bị bỏ qua sau khi bật sửa bằng nút hoặc sau khi kéo điểm; chữ đang gõ mất khi bấm ra ngoài, ô gõ tự mở lại ở lần sửa sau; phím mũi tên dời hình nhưng không được lưu.
- Thêm icon `Diagram`, `ShapeSquare`, `ShapeRectangle`, `ShapeTriangle`, `ShapeDiamond`, `LineSegment`, `Copy`, `Resize`, `ArrowsHorizontal` vào `shared/ui/icons.tsx`.
- Khôi phục phần tài liệu bị lần merge `c678a38` ghi đè: 6 dòng change log ngày 2026-12-14; nhật ký tháng 11 chỉ còn ở file lưu trữ; `TRACEABILITY.md` ghi lại mã commit và trạng thái Đã push (hai dòng mindmap: `56dd10e`).
- Free mindmap: nút **Tải lại** khi không tải được thì giữ cảnh báo xung đột và báo lỗi, không còn hiện "Saved" cho nội dung chưa lưu (`modules/mindmaps/store/maps.ts`).
- Free mindmap: bản vẽ đã bị xóa ở nơi khác thì **Tải lại** hiện trang không tìm thấy, không còn kẹt ở "Đang tải…" (`MindmapsModule.tsx`) (REQ-20261214-03).
- Thiết kế Notes (folder 3 cấp, soạn thảo có bảng, tự lưu 15 giây, ba cột), chờ duyệt: `docs/superpowers/specs/2026-12-15-notes-design.md` (REQ-20261215-01).
- Chủ dự án duyệt thiết kế Notes; thêm mục 3.23 vào BRD, dòng traceability và kế hoạch `docs/superpowers/plans/2026-12-15-notes.md` (REQ-20261215-01).
- Module **Notes** (`/notes`): folder 3 cấp, ba cột, soạn thảo WYSIWYG có bảng, tự lưu 15 giây và nút Save, toàn màn hình, menu folder trên rail; API `/api/notes` lọc theo chủ (REQ-20261215-01).
- Migration `0019_notes` (bảng `note_folders`, `notes`): **chạy `npm run db:migrate` lên Supabase trước khi push `main`**.
- Component dùng chung mới `Menu`, `SaveStatus` (Free mindmap dùng lại); thêm TipTap và `@radix-ui/react-dropdown-menu`; nâng bản vá 4 gói Radix (dialog, popover, toast, tooltip) để không có hai bản lớp overlay.
- Review độc lập Notes và sửa: thuộc tính lạ từ nội dung dán hoặc kéo cột làm note không lưu được; hộp liên kết không bấm chuột được; toàn màn hình không thấy trạng thái lưu; sắp theo ngày sửa sai khi khác múi giờ.
- Notes, theo góp ý của chủ dự án: icon trên rail bấm vào folder gốc, rê chuột hiện bảng folder cấp 1 (bỏ menu submenu 3 cấp; `Menu` bỏ `children`, `tooltip`, `side`; `Tooltip` thêm `disabled`); vùng gõ có nền riêng (token `--color-bg-editor`, 4 theme) và cột số dòng (REQ-20261215-01).

## 2026-12-14

- Thiết kế Free mindmap và tạo node tức thì trên Mindmap, chờ duyệt: `docs/superpowers/specs/2026-12-14-free-mindmap-design.md`.
- Chủ dự án duyệt thiết kế trên; viết kế hoạch thực hiện: `docs/superpowers/plans/2026-12-14-free-mindmap.md`.
- Thiết kế báo cáo Hạn công việc (10 tiêu chí, ngưỡng 1 tuần), chờ duyệt: `docs/superpowers/specs/2026-12-14-due-report-design.md`.
- Trang **Hạn công việc** (`/reports/due`) và hai tab trong Báo cáo; menu Báo cáo nay mở trang này trước. Không đổi API, database (REQ-20261214-01).
- Mindmap công việc: bấm **+** hiện node ngay với ô tên mở sẵn, lưu sau 15 giây không thao tác; API nhận thay đổi `create` (REQ-20261214-02).
- **Free mindmap** (`/mindmaps`): bản vẽ tự do của từng người, ghi chú, màu, tự lưu 15 giây, khung vẽ dùng chung với Mindmap công việc. Migration `0018_mindmaps`: **chạy `db:migrate` trên Supabase trước khi push** (REQ-20261214-03).
- Sửa theo review: nối Dependency tới mục vừa bị xóa (tab khác) nay trả 409 "Mục trước không còn tồn tại." thay vì 500 (`server/write/apply.ts`, test `dependency.db.test.ts`).
- Sửa theo review: mỗi IP lấy tối đa 10 mã captcha mới mỗi phút (429; đăng nhập sai khi hết lượt vẫn 401, không kèm mã mới) để chặn gọi dồn tốn quota ghi database (`server/auth/captcha.ts`, `routes.ts`, spec `brd/mypm-auth-spec.md` mục 8.1).
- Chủ dự án chốt giữ mật khẩu tối thiểu 8 ký tự (2026-12-14).
- Thiết kế báo cáo Hạn công việc đã được duyệt (2026-12-14), theo đúng file thiết kế; dòng "chờ duyệt" ở trên là bản ghi lúc viết.
- Sửa tài liệu theo review: mục Báo cáo Hạn công việc trong BRD đổi từ `3.21` (trùng Dependency) thành `3.22`; dòng `REQ-20261214-01` xuống cuối `TRACEABILITY.md`; các dòng "Chưa commit" của `REQ-20261205-01` đến `REQ-20261214-01` ghi mã commit và trạng thái Đã push; chuyển các ngày tháng 11/2026 sang `docs/changelog/CHANGE_LOGS_2026-11.md` vì file quá 300 dòng.
- Sửa build Cloudflare bị dừng: `npm test` là lệnh build, máy build chậm gấp ba nên một test dựng cả `<App/>` (`Auth.test.tsx`, "đăng nhập đúng thì quay lại đúng địa chỉ") quá 1 giây chờ của `findByRole` dù mã đúng. Nâng `asyncUtilTimeout` lên 10 giây (`src/test/setup.ts`), `testTimeout` và `hookTimeout` lên 30 giây (`vitest.config.ts`).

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

## Tháng cũ

- Tháng 11/2026: [docs/changelog/CHANGE_LOGS_2026-11.md](docs/changelog/CHANGE_LOGS_2026-11.md).
