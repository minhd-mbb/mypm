# CHANGE LOGS

Nhật ký thay đổi theo ngày, mới nhất ở trên. Mỗi yêu cầu làm thay đổi mã, schema, cấu hình hoặc
tài liệu thì thêm gạch đầu dòng ngắn; không sửa hay xóa dòng cũ.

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

## 2026-11-27

- Khởi tạo dự án React + TypeScript + Vite + Tailwind (commit `aee9889`).
- Thêm dữ liệu giả lập và quy tắc cộng dồn ngày, trạng thái (`src/domain/`).
- Thêm bốn view: Danh sách, Lịch tháng, Gantt, Mindmap (`src/views/`).
- Thêm thanh chọn phạm vi, bảng chi tiết, chế độ sáng tối, bố cục điện thoại (`src/App.tsx`, `src/components/`).
