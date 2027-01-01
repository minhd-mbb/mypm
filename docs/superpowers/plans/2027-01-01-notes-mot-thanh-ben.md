# Notes một thanh bên — kế hoạch triển khai

> Thực thi trong phiên (`executing-plans`), test viết trước, không commit khi chủ dự án chưa yêu cầu.

**Mục tiêu:** Gộp cây folder và danh sách note thành một thanh bên, làm lại phần nhìn của trình soạn, gắn bốn lớp CSS
của `styles/uiux-additions.css`.

**Thiết kế:** [2027-01-01-notes-mot-thanh-ben-design.md](../specs/2027-01-01-notes-mot-thanh-ben-design.md).

## Ràng buộc

- Không sửa `server/`, `domain/`, `sync/`, API; không thêm thư viện.
- Địa chỉ `?folder=&note=`, khóa `mypm-notes-view`, `mypm-notes-list-width` giữ nguyên.
- Token mới khai đủ 4 theme.
- Giữ nút Save, Ctrl+S, số dòng, kéo thả, xử lý xung đột.

## Điểm cần soi khi review

- Mở module không được gọi danh sách của folder đang đóng, cũng không gọi một folder hai lần.
- Người dùng đóng folder chứa note đang mở thì nó không tự mở lại.
- Folder đang đóng nhận note do kéo thả hoặc **Chuyển tới…**: mở ra thấy note đó.
- `ModuleFrame` của module khác không đổi độ rộng.
- Thanh bên rộng 200px: hàng sắp xếp xuống dòng, không tràn.

## Task 1: `ModuleFrame` nhận khoảng độ rộng riêng

**File:** `shared/layout/ModuleFrame.tsx`, `SidebarHandle.tsx`, `sidebarWidth.ts`; test `ModuleFrame.test.tsx`.

**Giao diện:** `interface SidebarSize { useWidth; min; max; initial; step }`; `ModuleFrame` thêm
`sidebarSize?: SidebarSize`, mặc định là khoảng hiện tại (160–256).

- [x] Test: có `sidebarSize` thì thanh bên rộng theo store đó và mép kéo có `aria-valuemin`/`max` của nó; không có thì như cũ.
- [x] Chạy, thấy hỏng; cài đặt; chạy, thấy đỗ.

## Task 2: Style bổ sung

**File:** `shared/styles/index.css`, `tokens.css`; test `themeContrast.test.ts`.

- [x] Test: mỗi theme có `--ui-field-border-hover` khác `--color-border-input`, đạt 3:1 trên page, surface, bar.
- [x] Test: `index.css` có `.ui-field`, `.ui-focus-ring`, `.ui-reading-content`, `.ui-truncate`, nhánh giảm chuyển động.
- [x] Chạy, thấy hỏng; cài đặt; chạy, thấy đỗ.

## Task 3: Cây một thanh bên

**File:** `notes/components/NoteTree.tsx` (mới; xóa `FolderTree.tsx`, `NoteList.tsx`), `NotesModule.tsx`,
`store/view.ts`, `MoveDialog.tsx`, `DeleteDialog.tsx`, `Breadcrumb.tsx`; test `NotesModule.test.tsx`,
`views/NoteEditor.test.tsx`.

**Giao diện:** `useNotesView`: `opened: Record<string, boolean>`, `toggle(id)`, `reveal(ids: string[])` thay
`closed`. `NoteTree` xuất `UNTITLED`; một `ul` tên **Cây folder**.

- [x] Test: gốc xếp folder rồi note; folder đóng sẵn và chưa gọi danh sách của nó; mở thì gọi đúng một lần.
- [x] Test: địa chỉ trỏ folder sâu, hoặc note trong folder, thì cấp cha tự mở; đóng lại thì giữ đóng.
- [x] Test: số note trên folder; ngày giờ là mô tả của dòng note; "Folder trống", "Đang tải…", lỗi có "Thử lại".
- [x] Test: đường dẫn ở header theo folder chứa note; `h1` "Notes".
- [x] Giữ các test tạo, đổi tên, chuyển, xóa, kéo thả, đổi sang cây.
- [x] Màn dưới 1024px (`matchMedia` giả): chưa chọn note thì cây nằm trong `main`.
- [x] Chạy, thấy hỏng; cài đặt; chạy, thấy đỗ.

## Task 4: Trình soạn

**File:** `notes/views/NoteEditor.tsx`, `components/EditorToolbar.tsx`, `LineNumbers.tsx`, `editor.css`; test
`views/NoteEditor.test.tsx`.

- [x] Test: khung giấy có `ui-reading-content`, chứa cả số dòng và vùng gõ; thanh định dạng giữ đủ nút, chia nhóm;
  ô liên kết dùng `ui-field`.
- [x] Chạy, thấy hỏng; cài đặt; chạy, thấy đỗ.

## Task 5: Kiểm chứng và tài liệu

- [x] Trình duyệt (API giả): 4 theme; 1440, 1280, 768, 390px; bàn phím; kéo thả; toàn màn hình; không lỗi console.
- [x] `npm test`, `npm run build`.
- [x] BRD NOTE-04, NOTE-21; `UI-DESIGN.md`; `docs/COMPONENTS.md`; `CHANGE_LOGS.md`; `TRACEABILITY.md`
  (REQ-20270101-03); `npm run version:stamp`.
