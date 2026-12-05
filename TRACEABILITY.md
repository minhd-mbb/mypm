# TRACEABILITY

Ma trận nối yêu cầu → BRD → contract → mã nguồn → kiểm thử → commit. Mỗi yêu cầu một dòng, cập nhật
tại chỗ. Ô không áp dụng ghi `N/A – lý do`. Quy tắc: [QUY_TRINH_PHAT_TRIEN.md](QUY_TRINH_PHAT_TRIEN.md).

- Người yêu cầu: chủ dự án; ngày yêu cầu nằm trong mã `REQ-yyyymmdd-nn`.
- Đường dẫn code tính từ `src/`.
- Mục BRD trỏ tới [brd/BRD_myPM.md](brd/BRD_myPM.md).
- Trạng thái: `Tương lai`, `Đang thảo luận`, `Chờ làm`, `Đã phân tích`, `Đang làm`, `Đã làm`,
  `Đã commit`, `Đã push`, `Đã deploy`.
- **UT** — test tự động chạy bằng `npm test`. **Thủ công** — AI thử trên trình duyệt (giả lập, không phải
  thiết bị thật).

## Ma trận

| Mã | Yêu cầu | BRD | Contract | Code | Unit test | Test thông luồng | Commit | Trạng thái |
|---|---|---|---|---|---|---|---|---|
| REQ-20261127-01 | Dữ liệu giả lập 5 cấp | 3.1, 3.6 | `modules/projects/domain/types.ts` | `modules/projects/domain/seed.ts` | UT: `seed` | Thủ công | `aee9889` | Đã push |
| REQ-20261127-02 | Cộng dồn ngày, trạng thái, tiến độ | 3.2 (BR-01..03) | `modules/projects/domain/types.ts` | `modules/projects/domain/tree.ts` | UT: `cộng dồn` (chỉ ngày; trạng thái, tiến độ chưa có) | Thủ công | `aee9889` | Đã push |
| REQ-20261127-03 | Dời nhánh, đặt ngày, chuyển cha | 3.2 (BR-04..08) | `modules/projects/store/data.ts` | `modules/projects/domain/tree.ts`, `modules/projects/store/data.ts` | UT: `thao tác` (BR-04 chỉ phần ngày) | Thủ công | `aee9889` | Đã push |
| REQ-20261127-04 | Chọn phạm vi, bảng chi tiết | 3.3 | N/A – giao diện | `modules/projects/components/Sidebar.tsx`, `modules/projects/components/DetailPanel.tsx` | N/A – giao diện | Thủ công | `aee9889` | Đã push |
| REQ-20261127-05 | View Danh sách | 3.4 | N/A – giao diện | `modules/projects/views/ListView.tsx` | N/A – giao diện | Thủ công | `aee9889` | Đã push |
| REQ-20261127-06 | View Lịch tháng | 3.4 | N/A – giao diện | `modules/projects/views/CalendarView.tsx` | N/A – giao diện | Thủ công: kéo dời, co giãn | `aee9889` | Đã push |
| REQ-20261127-07 | View Gantt | 3.4 | N/A – giao diện | `modules/projects/views/GanttView.tsx` | N/A – giao diện | Thủ công: kéo dời, co giãn, zoom | `aee9889` | Đã push |
| REQ-20261127-08 | View Mindmap | 3.4 | N/A – giao diện | `modules/projects/views/MindmapView.tsx` | N/A – giao diện | Thủ công: kéo bằng sự kiện chuột giả lập, cần thử chuột thật | `aee9889` | Đã push |
| REQ-20261127-09 | Giao diện sáng tối, điện thoại | 3.5 | N/A – giao diện | `shared/layout/ModuleFrame.tsx`, `shared/styles/index.css` | N/A – giao diện | Thủ công: 375px, chưa thử máy thật | `aee9889` | Đã push |
| REQ-20261128-01 | Thêm, xóa, sắp xếp mục | 3.7 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Đang làm (thêm, xóa: REQ-33, -34; sắp xếp chưa làm) |
| REQ-20261128-02 | Dependency, co kéo ngày | 3.7 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-03 | Kanban board | 3.7 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-04 | Vai trò và phân quyền theo Space | 4 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-05 | Quản trị người dùng, xác thực | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-06 | SSO cho ứng dụng khác | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-07 | Nhập, xuất dữ liệu | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-08 | Quiz | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-09 | Báo cáo | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-10 | Khung nhiều module, URL `/<module>/<chức năng>` | 2.2 | `shared/module.ts`, `modules/projects/url.ts` | `app/`, `shared/layout/`, `modules/*/index.ts` | UT: `url.test.ts` | Thủ công: máy tính, 375px, bản build | `23d6b25` | Đã push |
| REQ-20261128-11 | PostgreSQL, API, Supabase | 2, 3.8 | `modules/projects/domain/changes.ts`, `server/migrations/`, API `/api/health`, `/api/items`, `/api/changes` | `server/` (ở gốc repo), `modules/projects/sync/`, `modules/projects/store/`, `modules/projects/components/DetailPanel.tsx`, `shared/ui/VersionFooter.tsx` | UT: `server/*.test.ts`, `server/db/*.test.ts`, `server/write/*.test.ts`, `sync/*.test.ts(x)`, `sync.test.ts`, `DetailSave.test.tsx`; database: `npm run test:db` | Thủ công trên database local: bốn view, kéo Gantt, Lịch, Mindmap (Mindmap bằng sự kiện chuột giả lập), Save, hoàn tác trước khi gửi, tắt API, hai tab, 375px và 1366px; chưa chạy Supabase, Cloudflare | `de037fb` | Đang làm |
| REQ-20261128-12 | Ứng dụng Android | 1, 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-13 | Bộ tài liệu hướng dẫn riêng cho MyPM | 2 | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | `23d6b25` | Đã push |
| REQ-20261128-14 | Đưa giao diện về đúng `UI-DESIGN.md` | 2.1 (NFR-02) | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Chờ làm |
| REQ-20261128-15 | Đưa mã nguồn về đúng coding standard | 2.1 (NFR-03) | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Chờ làm |
| REQ-20261128-16 | Version stamp ở đáy ứng dụng | 2.1 (NFR-05) | `version.json` (`build`) | `shared/ui/VersionFooter.tsx`, `scripts/stamp-version.mjs`, `app/App.tsx` | UT: `src/version.test.ts` | Thủ công: máy tính, 375px, sáng và tối | `23d6b25` | Đã push |
| REQ-20261128-17 | Quy tắc dựng sẵn, tái sử dụng component | 2.1 (NFR-06) | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | `23d6b25` | Đã push |
| REQ-20261128-18 | Bảo vệ đầu vào: URL, dữ liệu đã lưu, CSP | 2.1 (NFR-07) | `modules/projects/url.ts`, `domain/validate.ts` | `url.ts`, `domain/validate.ts`, `vite.config.ts`, `index.html` | UT: `url.test.ts`, `validate.test.ts` | Thủ công: URL xấu, dữ liệu hỏng, CSP trên bản build | `23d6b25` | Đã push |
| REQ-20261128-19 | Hướng dẫn an toàn thông tin trong coding standard | 2.1 (NFR-07) | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | `23d6b25` | Đã push |
| REQ-20261128-20 | Component nền dùng chung (đợt 1) | 2.1 (NFR-06) | Props trong `shared/ui/` | `shared/ui/Button.tsx`, `Dialog.tsx`, `Drawer.tsx`, `EmptyState.tsx`, `shared/styles/tokens.css` | N/A – giao diện | Thủ công: drawer chi tiết, menu trượt, hộp xác nhận | `23d6b25` | Đang làm |
| REQ-20261128-21 | Superpowers và React Testing Library | 2.1 (NFR-08) | N/A – công cụ phát triển | `vitest.config.ts`, `src/test/setup.ts` | UT: `shared/ui/Dialog.test.tsx` | N/A – không đổi ứng dụng | `01cebc0` | Đang làm |
| REQ-20261128-22 | Trạng thái mới, đổi tên và màu | BRD_projects_status | `modules/projects/domain/types.ts`, `modules/projects/domain/validate.ts` | `modules/projects/components/common.tsx`, `modules/projects/views/`, `modules/projects/domain/seed.ts`, `shared/styles/tokens.css`, `shared/styles/index.css` | UT: `validate.test.ts`, `appearance.test.ts`, `GanttView.test.tsx`, `ListView.test.tsx` | Thủ công: bốn view, bản dev và bản build; 375px (Danh sách, chi tiết), 820px và 1366px; kéo thả Gantt, Lịch, Mindmap (Mindmap bằng sự kiện chuột giả lập); dữ liệu bản cũ; chưa thử máy thật, trình đọc màn hình | `de037fb` | Đã commit |
| REQ-20261128-23 | Quy tắc tính trạng thái cha, con | BRD_projects_status | `modules/projects/domain/types.ts`, `modules/projects/store/data.ts`, `shared/ui/Toast.tsx` | `modules/projects/domain/tree.ts`, `modules/projects/domain/status.ts`, `modules/projects/components/StatusField.tsx`, `modules/projects/components/UndoBar.tsx`, `modules/projects/components/UndoToast.tsx` | UT: `status.test.ts`, `data.test.ts`, `StatusField.test.tsx`, `DetailPanel.test.tsx`, `UndoBar.test.tsx`, `UndoToast.test.tsx`, `Toast.test.tsx` | Thủ công: đổi cả nhánh, hoàn tác bằng chuột và bàn phím | `de037fb` | Đã commit |
| REQ-20261128-24 | Danh sách: dot trạng thái, tooltip, bấm dòng, cột TT | 3.4 | `shared/ui/Tooltip.tsx` (props), `modules/projects/domain/outline.ts` | `modules/projects/components/StatusDots.tsx`, `useStatusChange.tsx`, `common.tsx`, `views/ListView.tsx` | UT: `Tooltip.test.tsx`, `StatusDots.test.tsx`, `outline.test.ts`, `ListView.test.tsx` | Thủ công: 375px, 768px, 820px, 1366px; bản build không lỗi console; chưa thử cảm ứng thật, trình đọc màn hình | `de037fb` | Đã commit |
| REQ-20261128-25 | ID số duy nhất và key của object | 3.1.1 | `modules/projects/domain/types.ts`, `domain/validate.ts`, `store/data.ts` (lưu `lastUid`) | `modules/projects/domain/identity.ts`, `domain/seed.ts`, `domain/tree.ts`, `components/DetailPanel.tsx` | UT: `identity.test.ts`, `validate.test.ts`, `tree.test.ts`, `data.test.ts`, `DetailPanel.test.tsx`, `ListView.test.tsx` | Thủ công trên bản build: dữ liệu lưu từ trước khi có key; key năm cấp; kéo đổi cha trên Mindmap (sự kiện chuột giả lập) rồi tải lại; 375px và 1366px | `de037fb` | Đã commit |
| REQ-20261128-26 | Chữ chỉ thị trạng thái, đổi màu To Do và Cancelled, Pending thành Hold | BRD_projects_status | `domain/types.ts` (chỉ nhãn) | `components/StatusLetters.tsx`, `components/common.tsx`, `views/ListView.tsx`, `shared/styles/tokens.css` | UT: `StatusLetters.test.tsx`, `ListView.test.tsx`, `StatusField.test.tsx` | Thủ công: Danh sách sáng và tối, đo tương phản chữ; Gantt, Lịch, Mindmap chế độ tối trên bản build. viền To Do sáng đổi thành `#667080` (4,59:1 trên dòng Urgent) | `de037fb` | Đã commit |
| REQ-20261128-27 | Bấm vào ô ngày là mở lịch | 3.4 | N/A – không đổi props | `shared/ui/DateInput.tsx` | UT: `DateInput.test.tsx` | Thủ công: trình duyệt máy tính; chưa thử điện thoại thật | `de037fb` | Đã commit |
| REQ-20261128-28 | Làm nổi nhánh đang mở ở Danh sách | 3.4 | N/A – giao diện | `modules/projects/domain/outline.ts`, `views/ListView.tsx`, `ProjectsModule.tsx` | UT: `outline.test.ts`, `ListView.test.tsx` | Thủ công: 375px (tối), 1000px (sáng, tối), dòng Urgent trong khung, console không lỗi | `de037fb` | Đã commit |
| REQ-20261128-29 | Lọc theo trạng thái và Urgent ở bốn view | 3.4.1 | `modules/projects/domain/filter.ts` | `domain/filter.ts`, `store/ui.ts`, `views/`, `components/common.tsx`, `components/FilterArea.tsx` | UT: `filter.test.ts`, `ListFilter.test.tsx`, `GanttView.test.tsx` | Thủ công trên database local: bốn view tối; Danh sách sáng và 375px; console không lỗi. Chưa thử cảm ứng thật, trình đọc màn hình | `6677ff2` | Đã commit |
| REQ-20261128-30 | Thanh trạng thái: tên database cạnh số phiên bản | 3.8 | `shared/ui/VersionFooter.tsx` (`info`) | `shared/ui/VersionFooter.tsx`, `modules/projects/sync/DbTarget.tsx`, `app/App.tsx` | UT: `VersionFooter.test.tsx`, `loading.test.tsx` | Thủ công: 1366px, 375px | `6677ff2` | Đã commit |
| REQ-20261128-31 | Sửa ngày, số ngày của mục cha và co giãn cấp dưới | 3.2 (BR-04, BR-09, BR-10), 3.4 | `modules/projects/store/data.ts` (`Undo`) | `domain/tree.ts`, `store/data.ts`, `components/DetailPanel.tsx`, `components/DurationInput.tsx`, `views/`, `shared/ui/DateInput.tsx` | UT: `domain/dates.test.ts`, `store/dates.test.ts`, `DateEditing.test.tsx`, `GanttDrag.test.tsx`, `DateInput.test.tsx` | Thủ công trên database local: kéo mép Gantt, lưu và Hoàn tác; bảng chi tiết 1366px, 375px. Chưa thử được kéo mép trên Lịch bằng chuột, chưa thử gõ ngày trên máy thật | `6677ff2` | Đã commit |
| REQ-20261128-32 | Nhớ view, phạm vi, đóng mở trên trình duyệt; thanh bên mặc định mở đến Project | 3.3 | `modules/projects/store/ui.ts` (khóa `mypm-projects-ui`) | `store/ui.ts`, `components/Sidebar.tsx`, `views/ListView.tsx`, `ProjectsModule.tsx` | UT: `store/ui.test.tsx`, `ListFilter.test.tsx` | Thủ công: tải lại Danh sách, Gantt; thanh bên; 375px; console không lỗi. Mindmap chưa thử tải lại | `6677ff2` | Đã commit |
| REQ-20261128-33 | Nút + thêm cấp dưới ở Danh sách, Gantt, Mindmap | 3.9 | `POST /api/items`, `domain/changes.ts` (`NewItem`) | `components/AddButton.tsx`, `components/CreatePanel.tsx`, `server/write/create.ts`, `url.ts` | UT: `CreateDelete.test.tsx`, `store/remove.test.ts`; database: `create.db.test.ts` | Thủ công trên database test: tạo Task, Subtask, Project; Gantt, Mindmap, 375px | `6677ff2` | Đã commit |
| REQ-20261128-34 | Xóa mục cùng cấp dưới, hoàn tác Subtask | 3.9 | `server/migrations/0001_retired_codes.sql`, thay đổi `delete` | `domain/remove.ts`, `store/data.ts`, `components/DetailPanel.tsx`, `server/write/policy.ts`, `ProjectsModule.tsx` | UT: `domain/remove.test.ts`, `store/remove.test.ts`, `CreateDelete.test.tsx`; database: `create.db.test.ts`, `schema.db.test.ts` | Thủ công trên database test: xóa, hoàn tác, key đã xóa bị từ chối | `6677ff2` | Đã commit |
| REQ-20261129-01 | Đăng nhập superadmin bằng username, mật khẩu (phần chạy local) | 3.10, [đặc tả](brd/mypm-auth-spec.md) | `/api/auth/*`, migration `0002_auth`, biến `APP_ORIGIN`, lệnh `npm run user` | `server/auth/`, `server/http.ts`, `app/auth/`, `shared/auth/`, `sync/queue.ts`, `scripts/user.ts` | UT: `server/auth/*.test.ts`, `app/auth/*.test.tsx`, `shared/auth/session.test.ts`; database: `auth.db.test.ts`, `routes.db.test.ts` | Thủ công trên database test: đăng nhập, hết phiên rồi gửi tiếp, đăng xuất, 375px | `01665e2` | Đã commit |
| REQ-20261129-02 | Cột module chỉ icon có tooltip; logo và favicon mới | 3.3 | N/A – chỉ giao diện | `app/ModuleSwitcher.tsx`, `public/favicon.svg`, `index.html` | UT: `app/ModuleSwitcher.test.tsx` | Thủ công: trỏ chuột, 375px | `01665e2` | Đã commit |
| REQ-20261129-03 | Đáy bảng chi tiết: Save, Reset bên trái, Xóa bên phải | 3.3 | N/A – chỉ giao diện | `modules/projects/components/DetailPanel.tsx` | UT: `DetailSave.test.tsx` | Thủ công trên database test | `01665e2` | Đã commit |
| REQ-20261129-04 | Chạy trên máy với database Supabase: TLS xác minh, giới hạn lệnh ghi, kiểm log | 3.8, [thiết kế](docs/superpowers/specs/2026-11-29-supabase-design.md) | biến `SUPABASE_CA_FILE`, lệnh `db:check`, migration `0003_revoke_api_roles` | `server/db/{connect,guard,check,cli}.ts`, `server/config.ts`, `scripts/user.ts` | UT: `connect`, `guard`, `check`; database: `check.db.test.ts`, `schema.db.test.ts` | Thủ công trên Supabase: `db:check`, migrate, nạp dữ liệu, tạo tài khoản; chủ dự án xác nhận đăng nhập và hiện dữ liệu | `a0cf57f` | Đã deploy |
| REQ-20261129-05 | Đưa web và API lên Cloudflare Workers qua Hyperdrive, giữ chạy local | 2, [thiết kế](docs/superpowers/specs/2026-11-29-cloudflare-design.md) | `wrangler.example.jsonc`, lệnh `dev:worker`, `cf:config`, `deploy`, biến `APP_ORIGIN`, binding `HYPERDRIVE` | `server/{worker,headers}.ts`, `scripts/{cloudflare,cf-config,deploy,worker-dev,run}.ts`, `vite.config.ts` | UT: `server/worker.test.ts`, `server/headers.test.ts`, `scripts/cloudflare.test.ts` | Thủ công trên Workers chạy ở máy với database test; bản thật: chủ dự án đăng nhập, xóa mục (2026-11-29); chưa đo CPU | `a0cf57f` | Đã deploy |
| REQ-20261129-06 | Bảng chi tiết: nút thanh dưới cùng cỡ và kiểu; thanh trên, thanh dưới nền xám nhạt | 3.3 | N/A – chỉ giao diện | `modules/projects/components/DetailPanel.tsx`, `shared/ui/Button.tsx` (`neutral`), `shared/styles/tokens.css` | UT: `DetailSave.test.tsx` | Thủ công trên database test: sáng, tối, 375px | `2314a0e` | Đã deploy |
| REQ-20261129-07 | Thanh bên: đổi `Tất cả` thành MyPM, nút + thêm Space | 3.9, [thiết kế](docs/superpowers/specs/2026-11-29-them-space-them-nhieu-design.md) | `parentId: null` ở `POST /api/items`, `new=root` | `components/{Sidebar,AddButton,CreatePanel}.tsx`, `url.ts`, `server/write/create.ts` | UT: `SpaceAndBulk.test.tsx`; database: `batch.db.test.ts` | Thủ công trên database test: 1366px, 375px | `7ded9b9` | Đã commit |
| REQ-20261129-08 | Thêm nhiều mục một lần bằng chữ, có bảng phân tích | 3.9, [thiết kế](docs/superpowers/specs/2026-11-29-them-space-them-nhieu-design.md) | `POST /api/items/batch` (`NewBatch`) | `domain/bulk.ts`, `components/{CreatePanel,BulkReview}.tsx`, `shared/ui/SegmentedControl.tsx`, `server/write/{create,schema}.ts` | UT: `domain/bulk.test.ts`, `store/batch.test.ts`, `SpaceAndBulk.test.tsx`; database: `batch.db.test.ts` | Thủ công trên database test: 1366px, 375px | `7ded9b9` | Đã commit |
| REQ-20261129-09 | Thanh trạng thái: phiên bản bên trái, trạng thái lưu `Saved` bên phải | 3.3, [thiết kế](docs/superpowers/specs/2026-11-29-them-space-them-nhieu-design.md) | N/A – chỉ giao diện | `shared/ui/VersionFooter.tsx`, `sync/SaveStatus.tsx`, `app/App.tsx` | UT: `VersionFooter.test.tsx`, `loading.test.tsx` | Thủ công trên database test: 1366px, 375px | `7ded9b9` | Đã commit |
| REQ-20261129-10 | Save ở bảng thêm, sửa thì đóng bảng và báo kết quả ở thanh trạng thái | 3.3, [thiết kế](docs/superpowers/specs/2026-11-29-them-space-them-nhieu-design.md) | N/A – chỉ giao diện | `shared/lib/notice.ts`, `shared/ui/FooterNotice.tsx`, `components/{DetailPanel,CreatePanel}.tsx` | UT: `FooterNotice.test.tsx`, `DetailSave.test.tsx`, `SpaceAndBulk.test.tsx` | Thủ công trên database test: 1366px, 375px | `7ded9b9` | Đã commit |
| REQ-20261129-11 | Feedback giai đoạn beta: link ở thanh trạng thái, popup nhập và lưu theo người dùng | 3.11, [thiết kế](docs/superpowers/specs/2026-11-29-feedback-beta-design.md), [kế hoạch](docs/superpowers/plans/2026-11-29-feedback-beta.md) | Bảng `auth_app.feedback`, migration `0004_feedback`; `GET`, `POST /api/feedback` | `src/app/feedback/`, `server/feedback/`, `shared/ui/VersionFooter.tsx` | UT: `Feedback.test.tsx`, `VersionFooter.test.tsx`; DB: `feedback/routes.db.test.ts`, `schema.db.test.ts` | Thủ công trên database test: 1366px, 375px | `3ce09d9` | Đã commit |
| REQ-20261130-01 | Danh sách: cột % hoàn thành cộng dồn, ô ngày và % gọn, đường kẻ phần trống | 3.2 (BR-03, BR-11), 3.4, [thiết kế](docs/superpowers/specs/2026-11-30-danh-sach-phan-tram-design.md) | `PatchFields.progress`, migration `0005_item_progress` | `modules/projects/domain/progress.ts`, `modules/projects/domain/tree.ts`, `modules/projects/views/ListView.tsx`, `modules/projects/components/NumberInput.tsx`, `server/` | UT: `progress`, `Progress.test.tsx`; DB: `apply.db`, `schema.db` | Thủ công (một phần): trang xem thử dữ liệu mẫu, rộng và điện thoại, sáng và tối; chưa thử lưu rồi tải lại trên ứng dụng thật | `9e2cbff` | Đã commit |
| REQ-20261201-01 | Sửa lỗi: sửa mục lưu được tên trống | 3.8 (SAVE-08) | `POST /api/changes`: tên trống hoặc chỉ khoảng trắng trả 400 | `modules/projects/domain/validate.ts`, `store/drafts.ts`, `components/DetailPanel.tsx`, `server/write/schema.ts` | UT: `DetailSave.test.tsx`, `server/write/schema.test.ts`; database: `apply.db.test.ts` | Thủ công trên bản build, database test local: 1366px sáng, tối; 375px tối; chưa thử điện thoại thật | `c41999a` | Đã commit |
| REQ-20261201-02 | Danh sách: thanh trượt %, sửa Số ngày, cột Trạng thái và Chuyển trạng thái, gạch tên đã đóng, tiêu đề viết hoa, bảng vừa khung; thanh bên co giãn | 3.3, 3.4, [thiết kế](docs/superpowers/specs/2026-12-01-danh-sach-trang-thai-so-ngay-design.md), [kế hoạch](docs/superpowers/plans/2026-12-01-danh-sach-trang-thai-so-ngay.md) | `shared/ui/PercentSlider.tsx` (props), `ModuleFrame` (`sidebarResizable`); thư viện `@radix-ui/react-popover` | `shared/ui/PercentSlider.tsx`, `shared/layout/{ModuleFrame,SidebarHandle,sidebarWidth}`, `modules/projects/views/ListView.tsx`, `ProjectsModule.tsx` | UT: `PercentSlider.test.tsx`, `ModuleFrame.test.tsx`, `ListColumns.test.tsx`, `Progress.test.tsx` | Thủ công trên bản build, database test local: 375–1920px, sáng và tối, kéo chuột thanh trượt và thanh bên; chưa thử cảm ứng, điện thoại thật | `4eec189`, `49da26d` | Đã commit |
| REQ-20261201-03 | Danh sách nới cột ngày, chỉ đậm trạng thái mục cuối nhánh; một hàng chú giải cho mọi view; Lịch tháng trống; Gantt kéo cột Tên, dải % và bỏ viền; Mindmap thêm, sửa tên tại chỗ, tìm, căn, toàn màn hình | 3.4, LOC-03, THEM-09, [thiết kế](docs/superpowers/specs/2026-12-01-bon-views-design.md), [kế hoạch](docs/superpowers/plans/2026-12-01-bon-views.md) | `shared/ui/ResizeHandle.tsx` (props), `AddButton` (`onAdd`, `busy`); không đổi API | `shared/{ui/ResizeHandle,lib/storedWidth}`, `modules/projects/{views,components/MindCard,components/NodeSearch,domain/quick,domain/search,store/newId}` | UT: `ListColumns.test.tsx`, `CalendarView.test.tsx`, `GanttView.test.tsx`, `MindmapView.test.tsx`, `quick.test.ts`, `search.test.ts` | Thủ công trên bản build, database test local: 375, 768, 1280, 1366px; kéo chuột cột Gantt và node; chưa thử cảm ứng, điện thoại thật | `e51fb27` | Đã commit |
| REQ-20261201-04 | Danh sách: thanh trượt Số ngày, cột ngày hẹp vừa đủ, căn giữa Chuyển/Bắt đầu/Kết thúc/Số ngày, nền hover đậm ở cột Chuyển; Mindmap đưa node mới vào giữa | 3.4, [thiết kế](docs/superpowers/specs/2026-12-01-so-ngay-can-giua-design.md) | N/A – chỉ đổi giao diện | `modules/projects/components/{DaysInput,StatusLetters}.tsx`, `views/{ListView,MindmapView}.tsx`, `shared/styles/index.css` | UT: `DaysInput.test.tsx`, `ListColumns.test.tsx`, `StatusLetters.test.tsx`, `MindmapView.test.tsx` | Thủ công trên bản build, database test local: 1280 và 1366px, sáng và tối, kéo chuột thanh trượt; chưa thử cảm ứng, điện thoại thật | N/A – chưa commit | Đã làm |
| REQ-20261201-05 | Project key 1–12 ký tự, gồm chữ và số, viết hoa, không khoảng trắng | 3.1.1 (KEY-01), THEM-03, [thiết kế](docs/superpowers/specs/2026-12-01-key-khung-assignee-design.md), [kế hoạch](docs/superpowers/plans/2026-12-01-key-khung-assignee.md) | `domain/identity.ts`, migration `0006` | `domain/{identity,validate}.ts`, `components/CreatePanel.tsx`, `server/write/schema.ts`, `server/db/schema.ts` | UT: `identity`, `validate`, `CreateDelete`, `server/write/schema`; database: `schema.db.test.ts`, `create.db.test.ts` | Thủ công trên database test, 1366px: tạo Project key 12 ký tự chữ số | `fe7a25a` | Đã commit |
| REQ-20261201-06 | Danh sách: nút đầu tên chỉ bật, tắt khung quanh nhánh; mở đóng bằng chỗ trống | 3.4, [thiết kế](docs/superpowers/specs/2026-12-01-key-khung-assignee-design.md), [kế hoạch](docs/superpowers/plans/2026-12-01-key-khung-assignee.md) | N/A – giao diện | `domain/outline.ts`, `views/ListView.tsx` | UT: `outline.test.ts`, `ListView.test.tsx`, `ListFilter.test.tsx` | Thủ công trên database test, 1366px: khoanh, mở nhánh, bỏ khung, sáng và tối | `fe7a25a` | Đã commit |
| REQ-20261201-07 | Ô Assignee gõ tự do ở bảng chi tiết | 3.1, 3.3, [thiết kế](docs/superpowers/specs/2026-12-01-key-khung-assignee-design.md), [kế hoạch](docs/superpowers/plans/2026-12-01-key-khung-assignee.md) | `Item.assignee`, `PatchFields`, migration `0006` | `domain/{types,changes,validate}.ts`, `store/{data,drafts}.ts`, `sync/{diff,apply,policy}.ts`, `components/DetailPanel.tsx`, `server/` | UT: `DetailSave`, `drafts`, `diff`, `validate`, `server/write/schema`, `rows`; database: `apply.db.test.ts`, `schema.db.test.ts` | Thủ công trên database test, 1366px: lưu rồi tải lại | `fe7a25a` | Đã commit |
| REQ-20261202-01 | Thứ tự mặc định theo ngày bắt đầu; kéo thả, phím đổi thứ tự dùng chung cho Danh sách, Gantt, Mindmap, thanh bên, Mục con; lưu trên trình duyệt; nút Đặt lại thứ tự | 3.4, 3.7, [thiết kế](docs/superpowers/specs/2026-12-02-keo-tha-thu-tu-design.md), [kế hoạch](docs/superpowers/plans/2026-12-02-keo-tha-thu-tu.md) | `domain/order.ts`, `store/ui.ts` (`order`) | `domain/{order,outline}.ts`, `store/ui.ts`, `ProjectsModule.tsx`, `components/{ReorderHandle,ResetOrderButton}.tsx`, `views/{useReorder,ListView,GanttView,MindmapView}` | UT: `order.test.ts`, `outline.test.ts`, `ui.test.tsx`, `ReorderHandle`, `ResetOrderButton`, `Ordering`, `ListReorder`, `GanttReorder`, `MindmapView` | Thủ công trên database test, 1366px: kéo thật ở Danh sách và Mindmap, tải lại còn nguyên, Gantt theo cùng thứ tự, đặt lại | `fe7a25a` | Đã commit |
| REQ-20261202-02 | Check-in công việc: cột Check-In ở Danh sách, popup ghi chú, panel lịch sử, bảng `checkins` | [thiết kế](docs/superpowers/specs/2026-12-02-checkin-design.md), [kế hoạch](docs/superpowers/plans/2026-12-02-checkin.md) | Bảng `checkins` (migration `0007`), API `/api/checkins` | `server/checkin/`, `server/db/schema.ts`, `domain/checkin.ts`, `sync/checkinApi.ts`, `store/{checkins,useCheckinToday}`, `components/{CheckInCell,CheckInPopup,CheckInHistory}.tsx`, `views/ListView.tsx` | UT: `checkin.test.ts`, `checkinApi.test.ts`, `checkins.test.ts`, `CheckInPopup`, `CheckInHistory`, `ListCheckIn`; database: `schema.db.test.ts`, `checkin/routes.db.test.ts`; `checkin/routes.test.ts` | Thủ công trên database test, 1366px: check-in có và không ghi chú, nhiều lần, lịch sử, xóa dòng, xóa object | `fe7a25a` | Đã commit |
| REQ-20261202-03 | Công việc lặp lại trên Lịch: nút Thêm Công việc, panel, luật lặp, badge ở Lịch tháng, dạng Tuần, đánh dấu từng lần | 3.4, 3.7, [thiết kế](docs/superpowers/specs/2026-12-02-viec-lap-lai-design.md), [kế hoạch](docs/superpowers/plans/2026-12-02-viec-lap-lai.md) | Bảng `recurring_tasks`, `recurring_marks` (migration `0008`), API `/api/recurring`, `domain/recurrence.ts` | `domain/recurrence.ts`, `server/recurring/`, `server/db/schema.ts`, `sync/recurringApi.ts`, `store/recurring.ts`, `shared/ui/DateInput.tsx`, `components/{RecurrenceField,RecurringPanel,OccurrenceBadge,RecurringWeek}.tsx`, `views/CalendarView.tsx` | UT: `recurrence.test.ts`, `recurringApi.test.ts`, `recurring.test.ts`, `DateInput.test.tsx`, `RecurrenceField`, `RecurringPanel`, `OccurrenceBadge`, `RecurringWeek`, `CalendarView`; database: `schema.db.test.ts`, `recurring/routes.db.test.ts`; `recurring/routes.test.ts` | Thủ công trên database test, 1366px: từng kiểu lặp, badge Tháng và Tuần, đánh dấu, sửa luật, xóa | `fe7a25a` | Đã commit |
| REQ-20261205-01 | Frosted blur bật theo thuộc tính, độ đục mặc định 30% | 3.5, [thiết kế](docs/superpowers/specs/2026-12-05-float-message-frosted-design.md) | `frosted` của `Dialog`, `Drawer`, float message | `shared/lib/frosted.ts`, `shared/ui/Dialog.tsx`, `Drawer.tsx`, `shared/styles/index.css` | UT: `frosted.test.tsx` | Thủ công trên trang thử tạm (không API): hộp thoại frosted sáng; chưa thử bảng trượt trên trình duyệt | Chưa commit | Đã làm |
| REQ-20261205-02 | Float message dùng chung; quy tắc dùng; tài liệu component | 3.5, [thiết kế](docs/superpowers/specs/2026-12-05-float-message-frosted-design.md) | `shared/lib/floatMessage.ts` | `shared/lib/floatMessage.ts`, `shared/ui/FloatMessages.tsx`, `app/App.tsx`, `docs/COMPONENTS.md` | UT: `FloatMessages.test.tsx`, `CheckInPopup.test.tsx`, `ListReorder.test.tsx`, `MindmapView.test.tsx`, `RecurringPanel.test.tsx` | Thủ công trên trang thử tạm (không API): ba vị trí, sáng, tối, 375px, hộp thoại đang mở; chưa thử trong ứng dụng đã đăng nhập, chưa thấy hiệu ứng trượt (trình duyệt bật giảm chuyển động) | Chưa commit | Đã làm |
| REQ-20261205-03 | Màn đăng nhập: ô lớn, mắt trong ô, CAPTCHA, thông báo lỗi và số lượt sai | 3.10, [thiết kế](docs/superpowers/specs/2026-12-05-dang-nhap-doi-mat-khau-design.md) | `/api/auth`, migration `0010_captcha_revoke` (chưa chạy trên Supabase) | `server/auth/{captcha,captchaImage,attempts,routes}.ts`, `src/app/auth/LoginPage.tsx`, `src/shared/ui/PasswordInput.tsx` | UT: `captchaImage.test`, `account.db.test`, `routes.db.test`, `Auth.test`, `PasswordInput.test` | Chưa thử trên trình duyệt bước nhập đúng CAPTCHA (agent không giải CAPTCHA) | Chưa commit | Đã làm |
| REQ-20261205-04 | Quản lý user: thông tin, level, phân quyền Space/Project, cấp lại mật khẩu | 4 (USR-01…11), [thiết kế](docs/superpowers/specs/2026-12-05-quan-ly-user-phan-quyen-design.md), [kế hoạch](docs/superpowers/plans/2026-12-05-quan-ly-user-phan-quyen.md) | `/api/users` (chỉ Superadmin); `GET /api/items` lọc theo quyền; migration `0011_users_grants` (chưa chạy trên Supabase) | `server/users/`, `server/write/{access,policy,apply,create}.ts`, `server/read/items.ts`, `src/modules/projects/domain/access.ts`, `src/modules/settings/`, `src/shared/ui/Tabs.tsx` | UT: `UsersScreens.test`, `Permissions.test`, `Tabs.test`, `password.test`; DB: `users/routes.db.test` và test route có sẵn | Thủ công trên database test: tạo user, đặt mật khẩu, gán một Project, đăng nhập chỉ thấy Project đó, Space chỉ đọc, không vào được màn Người dùng. Chưa thử: ghi bằng user bị giới hạn, Viewer, khóa ở Gantt, Mindmap, Lịch, tối và điện thoại, chép clipboard | Chưa commit | Đã làm |
| REQ-20261205-05 | Đổi mật khẩu từ avatar; buộc đăng nhập lại khi bị khóa hoặc đổi mật khẩu | 3.10, [thiết kế](docs/superpowers/specs/2026-12-05-dang-nhap-doi-mat-khau-design.md) | `/api/auth`, migration `0010_captcha_revoke` (chưa chạy trên Supabase) | `server/auth/{sessions,users,routes}.ts`, `src/app/auth/{UserMenu,ChangePasswordDialog,ReloginDialog,Account}.tsx`, `src/shared/auth/session.ts` | UT: `account.db.test`, `auth.db.test`, `Auth.test`, `session.test` | Chưa thử popup đăng nhập lại trên trình duyệt | Chưa commit | Đã làm |
| REQ-20261205-06 | Việc lặp lại gán theo Space hoặc Project, Lịch hiện theo mục đang chọn | 3.14 (REC-08…10), [thiết kế](docs/superpowers/specs/2026-12-05-viec-lap-lai-gan-muc-design.md), [kế hoạch](docs/superpowers/plans/2026-12-05-viec-lap-lai-gan-muc.md) | `itemId` của `/api/recurring`; migration `0012_recurring_item` (chưa chạy trên Supabase) | `domain/recurringScope.ts`, `server/recurring/`, `RecurringPanel`, `RecurringWeek`, `CalendarView`, `DetailPanel` | UT: `recurringScope.test`, `RecurringPanel.test`, `RecurringWeek.test`, `CalendarView.test`, `CreateDelete.test`; DB: `recurring/routes.db.test`, `schema.db.test` | Chưa thử trên trình duyệt | Chưa commit | Đã làm |
| REQ-20261205-07 | Logo và favicon dùng ảnh `public/apps.png`; mục chưa check-in chỉ hiện icon `Check` khi trỏ vào | 3.13 (CHK-01) | N/A – chỉ giao diện | `app/ModuleSwitcher.tsx`, `public/apps.png`, `index.html`, `CheckInCell.tsx` | UT: `ModuleSwitcher.test`, `ListCheckIn.test` | Chưa thử trên trình duyệt ứng dụng | Chưa commit | Đã làm |
| REQ-20261205-08 | Báo cáo check-in theo tuần, tháng: bảng công việc × ngày và nhật ký | 3.15 (RPT-01…07), [thiết kế](docs/superpowers/specs/2026-12-05-checkin-report-design.md), [kế hoạch](docs/superpowers/plans/2026-12-05-checkin-report.md) | `GET /api/checkins/range`; không migration | `src/modules/reports/`, `server/checkin/`, `projects/sync/checkinApi.ts`, `projects/store/useProjectTree.ts` | UT: `period.test`, `report.test`, `CheckInReportView.test`, `checkin/routes.test`; DB: `checkin/routes.db.test` | Trình duyệt: chỉ trang xem thử bằng dữ liệu giả (cây tuần sáng, tối); chưa thử trong ứng dụng đã đăng nhập | Chưa commit | Đã làm |

## Chi tiết yêu cầu

### REQ-20261201-01 — tên mục không được trống

Sửa lỗi nhỏ, không viết spec và kế hoạch riêng. Tiêu chí nghiệm thu:

- Ở bảng chi tiết, tên trống hoặc chỉ gồm khoảng trắng thì Save bị khóa và có câu báo ngay dưới ô.
- Hộp hỏi khi rời bảng, chọn Lưu: không gửi gì, ở lại bảng.
- `POST /api/changes` có tên trống hoặc chỉ gồm khoảng trắng trả 400, cả gói không được ghi.
- Không làm: tự cắt khoảng trắng đầu cuối khi sửa; ràng buộc CHECK ở database (cần migration trên dữ liệu thật).

### REQ-20261128-11 — tiêu chí nghiệm thu giai đoạn 1

[Kế hoạch](docs/superpowers/plans/2026-11-28-db-giai-doan-1-local.md). Đã làm xong giai đoạn 1.

- Đổi database bằng một biến trong `.env.local`; giai đoạn này không ghi gì lên Supabase.
- Bốn view đọc, ghi database local; tải lại trang vẫn còn thay đổi.
- Lúc lưu, lỗi và xung đột đúng [DATA_WRITE_POLICY.md](docs/DATA_WRITE_POLICY.md).
- Còn lại: giai đoạn 2 (Supabase), giai đoạn 3 (Cloudflare, đo CPU của mã thật cả đọc lẫn ghi).

### REQ-20261128-11 — tiêu chí nghiệm thu giai đoạn 0

Thiết kế và kế hoạch: [spec](docs/superpowers/specs/2026-11-28-database-api-design.md),
[plan](docs/superpowers/plans/2026-11-28-db-giai-doan-0-do-cpu.md).

- Có số đo CPU thật của đọc toàn bộ mục và ghi một gói trên Workers gói Free.
- Kết luận Đạt hoặc Không đạt mức 10 ms.
- Đo xong không còn Worker thử, bảng thử và mã thử.

### REQ-20261128-25 — tiêu chí nghiệm thu

Thiết kế và kế hoạch: [spec](docs/superpowers/specs/2026-11-28-id-va-key-design.md),
[plan](docs/superpowers/plans/2026-11-28-id-va-key.md).

- ID-01 đến ID-03, KEY-01 đến KEY-06 trong thiết kế đúng.
- Dữ liệu đã lưu được cấp ID, key khi nạp và giữ nguyên thay đổi.
- Key chỉ hiện ở bảng chi tiết; ID không hiện ở đâu.
- Ngoài phạm vi: liên kết trực tiếp, sửa key, tạo và xóa object.

### REQ-20261128-24 — tiêu chí nghiệm thu

Thiết kế và kế hoạch: [spec](docs/superpowers/specs/2026-11-28-danh-sach-dot-tt-design.md),
[plan](docs/superpowers/plans/2026-11-28-danh-sach-dot-tt.md).

- Đổi trạng thái bằng một cú bấm dot; mục cha chỉ To Do, Cancelled, có xác nhận và hoàn tác.
- Tooltip tên trạng thái hiện ngay khi trỏ hoặc focus.
- Bấm chỗ trống ở ô Công việc mở, đóng cấp dưới.
- Cột TT đánh số theo bảng đang hiện, từ Epic trở xuống.
- Ngoài phạm vi: ID, key, các view khác.

### REQ-20261128-22, -23 — tiêu chí nghiệm thu

Thiết kế: [docs/superpowers/specs/2026-11-28-trang-thai-va-urgent-design.md](docs/superpowers/specs/2026-11-28-trang-thai-va-urgent-design.md).
Kế hoạch: [docs/superpowers/plans/2026-11-28-trang-thai-va-urgent.md](docs/superpowers/plans/2026-11-28-trang-thai-va-urgent.md).

- 5 trạng thái và cờ Urgent hiển thị đúng ở bốn view và bảng chi tiết, 375px và 1366px, sáng và tối.
- ST-01 đến ST-13 và bảng ví dụ trong BRD trạng thái đúng.
- Đặt To Do hoặc Cancelled ở mục cha: hỏi xác nhận kèm số mục, hoàn tác được trong 10 giây.
- Không còn gì để tính tiến độ thì hiện `—`.
- Dữ liệu đã lưu từ bản trước nạp được nguyên vẹn.
- Ngoài phạm vi: lọc theo trạng thái, Kanban, hoàn tác nhiều bước.

### REQ-20261128-21 — còn lại

- Chủ dự án bật plugin Superpowers và mở phiên mới; kiểm tra skill `superpowers:*` đã có.

### REQ-20261128-10, -18 — tiêu chí nghiệm thu

- Mỗi view và mục cài đặt có URL riêng; tải lại trang giữ đúng màn hình, phạm vi, mục đang mở.
- Nút Back đóng được bảng chi tiết.
- URL không tồn tại hiện trang không tìm thấy, không in lại đường dẫn.
- Tham số không hợp lệ bị loại, ứng dụng không lỗi.
- Dữ liệu đã lưu bị hỏng thì dùng dữ liệu ban đầu.
- Bản build có CSP, console không báo vi phạm.
- Ngoài phạm vi: đăng nhập, phân quyền thật, header khi deploy.

### REQ-20261128-16 — tiêu chí nghiệm thu

- Mọi view hiển thị `MyPM · Build yymmdd.hhmm` ở đáy ứng dụng, khớp `version.json`.
- `npm run version:stamp` ghi stamp theo ngày giờ hiện tại.
- Ngoài phạm vi: git hook ép buộc cập nhật stamp.

### REQ-20261128-14 — khoảng cách đã biết so với `UI-DESIGN.md` (rà ngày 2026-11-28)

- Màn hình cũ của module Dự án chưa dùng token màu; còn class bảng màu Tailwind và mã hex.
- Thanh Gantt, lịch và chấm trạng thái chỉ phân biệt bằng màu.
- Tooltip dùng thuộc tính `title`; chưa có thành phần tooltip.
- Có chữ 10px và chữ 11px ngoài danh sách ngoại lệ.
- Màn hình cũ còn dùng class `.btn`, `.field` thay vì component dùng chung.
- Component đã đồng ý nhưng chưa dựng: xem `UI-DESIGN.md` mục 5.0.
- Chưa rà vùng chạm 44px, trạng thái rỗng, `prefers-reduced-motion`.

### REQ-20261128-15 — khoảng cách đã biết so với `CODING_STANDARD_AI.md`

- Chưa cấu hình lint và format (cần thêm thư viện, chờ đồng ý).
- Đã xong: validate dữ liệu đọc từ localStorage (REQ-20261128-18).
