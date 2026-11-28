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
| REQ-20261128-01 | Thêm, xóa, sắp xếp mục | 3.7 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-02 | Dependency, co kéo ngày | 3.7 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-03 | Kanban board | 3.7 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-04 | Vai trò và phân quyền theo Space | 4 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-05 | Quản trị người dùng, xác thực | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-06 | SSO cho ứng dụng khác | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-07 | Nhập, xuất dữ liệu | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-08 | Quiz | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-09 | Báo cáo | 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-10 | Khung nhiều module, URL `/<module>/<chức năng>` | 2.2 | `shared/module.ts`, `modules/projects/url.ts` | `app/`, `shared/layout/`, `modules/*/index.ts` | UT: `url.test.ts` | Thủ công: máy tính, 375px, bản build | `23d6b25` | Đã push |
| REQ-20261128-11 | PostgreSQL, API, Supabase | 2 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-12 | Ứng dụng Android | 1, 5 | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Tương lai |
| REQ-20261128-13 | Bộ tài liệu hướng dẫn riêng cho MyPM | 2 | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | `23d6b25` | Đã push |
| REQ-20261128-14 | Đưa giao diện về đúng `UI-DESIGN.md` | 2.1 (NFR-02) | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Chờ làm |
| REQ-20261128-15 | Đưa mã nguồn về đúng coding standard | 2.1 (NFR-03) | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Chờ làm |
| REQ-20261128-16 | Version stamp ở đáy ứng dụng | 2.1 (NFR-05) | `version.json` (`build`) | `shared/ui/VersionFooter.tsx`, `scripts/stamp-version.mjs`, `app/App.tsx` | UT: `src/version.test.ts` | Thủ công: máy tính, 375px, sáng và tối | `23d6b25` | Đã push |
| REQ-20261128-17 | Quy tắc dựng sẵn, tái sử dụng component | 2.1 (NFR-06) | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | `23d6b25` | Đã push |
| REQ-20261128-18 | Bảo vệ đầu vào: URL, dữ liệu đã lưu, CSP | 2.1 (NFR-07) | `modules/projects/url.ts`, `domain/validate.ts` | `url.ts`, `domain/validate.ts`, `vite.config.ts`, `index.html` | UT: `url.test.ts`, `validate.test.ts` | Thủ công: URL xấu, dữ liệu hỏng, CSP trên bản build | `23d6b25` | Đã push |
| REQ-20261128-19 | Hướng dẫn an toàn thông tin trong coding standard | 2.1 (NFR-07) | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | N/A – chỉ sửa tài liệu | `23d6b25` | Đã push |
| REQ-20261128-20 | Component nền dùng chung (đợt 1) | 2.1 (NFR-06) | Props trong `shared/ui/` | `shared/ui/Button.tsx`, `Dialog.tsx`, `Drawer.tsx`, `EmptyState.tsx`, `shared/styles/tokens.css` | N/A – giao diện | Thủ công: drawer chi tiết, menu trượt, hộp xác nhận | `23d6b25` | Đang làm |
| REQ-20261128-21 | Superpowers và React Testing Library | 2.1 (NFR-08) | N/A – công cụ phát triển | `vitest.config.ts`, `src/test/setup.ts` | UT: `shared/ui/Dialog.test.tsx` | N/A – không đổi ứng dụng | Chưa commit | Đang làm |
| REQ-20261128-22 | Trạng thái mới, đổi tên và màu | BRD_projects_status | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Đã phân tích |
| REQ-20261128-23 | Quy tắc tính trạng thái cha, con | BRD_projects_status | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | N/A – chưa làm | Đã phân tích |

## Chi tiết yêu cầu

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
