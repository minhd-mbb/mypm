# Bàn làm việc — đợt 4: Kanban, Lịch, nút Thêm, số việc trên cây

> Thực thi trong phiên (`superpowers:executing-plans`), mỗi việc viết test trước (TDD). Không commit.

**Goal:** Kanban và Lịch phẳng theo thiết kế, đầu trang có nút "Thêm", cây ghi số việc đang mở.

**Spec:** [thiết kế bàn làm việc](../specs/2027-01-01-ban-lam-viec-design.md) §5, §7.3, §7.5.

## Global Constraints

- Không đổi API, database, quyền, cách lưu, DateInput; không thêm thư viện, màu, font, icon ngoài `icons.tsx`.
- Quy tắc nghiệp vụ nằm trong `domain/`.
- Bốn theme, chữ đạt 4,5:1, focus thấy được, không dùng `title=` làm gợi ý.

## Review Focus

- Kéo card tới cột đang thu: cột mở rộng mà không nhấp nháy, card vẫn nằm dưới con trỏ.
- Bàn phím chuyển card vào cột đang thu: cột mở ra, focus ở lại tay nắm của card.
- Khóa node: cây chỉ còn nhánh đó, số việc vẫn đúng.
- Người không có quyền thêm: không thấy nút ở đầu trang.
- Lịch khi khung chi tiết mở, đóng: lưới theo bề rộng mới, không cuộn ngang.

## Tasks

### Task 1: Số việc đang mở trên cây

- `domain/dueRules.ts`: `openCounts(tree: Tree): Record<string, number>` — số việc cuối nhánh chưa đóng **dưới**
  mỗi node (cùng định nghĩa `openLeaves`); node không có cấp dưới hoặc bằng 0 thì không có khóa.
- `components/Sidebar.tsx`: số nằm cuối dòng cây (`aria-hidden`, là mô tả của nút: "N việc đang mở"); dòng bo 8px.
- Test: `dueRules.test.ts`, `components/TreeCounts.test.tsx`.

### Task 2: Nút "Thêm {cấp con}" ở đầu trang

- `components/AddButton.tsx`: `HeaderAddButton({ node?: Item })`; `ProjectsModule` truyền vào `ModuleFrame actions`,
  trừ view Lặp lại. Ở gốc chỉ Superadmin thấy "Thêm Space". Điện thoại không hiện (bố cục điện thoại giữ nguyên).
- Test: `HeaderAdd.test.tsx`.

### Task 3: Kanban

- Cột nền trong, viền 1px; card viền 1px, chỉ đổ bóng khi kéo. Cột trạng thái không có card thu thành 44px
  (`data-collapsed`), mở khi card được kéo tới; cột Hôm nay không thu. Card đang xem `aria-current`, nền chọn.
- Bề rộng tối thiểu của bảng tính theo số cột đang mở (144px) và đang thu (44px).
- Khi cột đổi bề rộng giữa lúc kéo, bù độ dời của card để nó vẫn theo con trỏ.
- Test: thêm vào `KanbanView.test.tsx`.

### Task 4: Lịch

- Hàng công cụ: rãnh Tháng/Tuần, tên tháng, nút Hôm nay, ‹ › (chỉ ở dạng Tháng — khung tuần vốn cố định quanh hôm
  nay), chú giải bên phải. Bỏ thanh đầu của FullCalendar.
- Lưới trải phẳng; thanh việc của Subtask bỏ nhãn cấp; mục đang xem viền `primary`.
- Đo trên trình duyệt: lưới theo bề rộng khi khung chi tiết mở, đóng; ngày ngoài tháng đạt 4,5:1.
- Test: thêm vào `CalendarView.test.tsx`.

## Kiểm chứng

`npx tsc --noEmit -p .`, `npm test`; xem trình duyệt ở 1280×800 với khung chi tiết mở.
