# Notes một thanh bên và làm lại giao diện — thiết kế

Ngày 2027-01-01. Chủ dự án đã chọn **phương án B** trong phiên làm việc; tài liệu **đã được duyệt** cùng ngày và đã làm.
Nguồn: skill `mypm-uiux`, [DESIGN_SYSTEM.md](../../ui-ux/DESIGN_SYSTEM.md),
[REVIEW_AND_PRIORITIES.md](../../ui-ux/REVIEW_AND_PRIORITIES.md), `styles/uiux-additions.css`; bố cục một thanh bên
tham khảo `brd/notes-design-kit/`.

## 1. Mục đích

Notes đang có hai cột điều hướng (cây folder, danh sách note) trước trình soạn; tên note bị cắt, thanh định dạng
xuống nhiều hàng, vùng soạn trải nền hết cột. Gộp hai cột thành một, làm lại phần nhìn để đọc và viết thoải mái hơn.

## 2. Phương án

| | Nội dung | Đánh đổi |
|---|---|---|
| A | Giữ ba cột, làm lại phần nhìn | Ít rủi ro; vùng soạn vẫn hẹp |
| **B (chọn)** | Gộp cây folder và danh sách note thành một thanh bên | Vùng soạn rộng hơn; đổi NOTE-04, NOTE-21, viết lại test danh sách |
| C | Chỉ gắn CSS bổ sung | Gần như không thấy khác |

## 3. Bố cục

```text
┌────┬───────────────────────┬──────────────────────────────────────────────┐
│Rail│ Notes              ⇤  │ Notes / Công việc                          ☾ │
│    ├───────────────────────┼──────────────────────────────────────────────┤
│    │ [TÊN][NGÀY SỬA]  📁 ＋│ Tiêu đề note                      SAVE  ⛶    │
│    ├───────────────────────┤ ↶ ↷ │ ĐOẠN H1 H2 H3 │ B I U S │ …            │
│    │ Notes                 │ ┌──────────── trang giấy ──────────────┐     │
│    │ ⊞ Cá nhân          2  │ │ 1  Mục tiêu quý 1                    │     │
│    │ ⊟ Công việc        1  │ │ 2  Tập trung hoàn thiện…             │     │
│    │   ⊞ Biên bản họp      │ └──────────────────────────────────────┘     │
│    │   Ghi chú tuần     ⋯  │                                              │
│    │   30/12/2026 10:15    │                                              │
│    │ Danh sách mua đồ   ⋯  │                                              │
│    │ cho căn bếp mới…      │                                              │
│    │ 30/12/2026 10:15      │                                              │
└────┴───────────────────────┴──────────────────────────────────────────────┘
```

- Thanh bên dùng khung sẵn có của `ModuleFrame`: nút ẩn, hiện, kéo đổi độ rộng. `ModuleFrame` nhận thêm khoảng độ
  rộng riêng; Notes dùng 200–480px, mặc định 288px, và **giữ khóa đã lưu** `mypm-notes-list-width` của cột danh sách.
- Header hiện đường dẫn folder (bấm được) thay cho chữ "Notes" lặp lại; `h1` "Notes" ẩn cho trình đọc màn hình.
  Đang mở note thì đường dẫn là folder chứa note.

## 4. Cây một thanh bên

- Dòng gốc **Notes**, dưới nó mỗi cấp xếp folder trước (theo tên), note sau (theo cách sắp đã chọn). Giữ đường chấm
  và dấu `+`/`−` như các cây khác trong ứng dụng.
- Folder: tên, số note nằm trực tiếp (đã có sẵn trong dữ liệu), menu `⋯`. Bấm tên: chọn và mở folder; đóng bằng `−`.
- Note: tên **tối đa 2 dòng**, ngày giờ sửa ở **dòng dưới**, menu `⋯`. Bấm: mở note, địa chỉ là folder chứa note.
- **Note của một folder chỉ tải khi mở folder đó.** Trong lúc tải hiện "Đang tải…", lỗi thì có "Thử lại", folder
  không có gì thì ghi "Folder trống".
- Folder **đóng sẵn** (trước đây cây mở sẵn), để không gọi API cho mọi folder khi vào Notes. Folder đã mở được nhớ
  trong `mypm-notes-view` (thêm trường `opened`). Folder trong địa chỉ, folder chứa note đang mở và các cấp cha tự mở.
- Hàng trên cùng: sắp xếp **Tên / Ngày sửa**, **Folder mới**, **Note mới**. Tạo mới nằm trong folder đang chọn;
  tooltip ghi rõ tên folder. Folder cấp 3 không có **Folder mới**.
- Kéo thả, đổi tên tại chỗ, **Chuyển tới…**, xóa có xác nhận, menu chuột phải: giữ nguyên. Thả được lên folder và
  dòng gốc.

## 5. Trình soạn

- Hàng tiêu đề: tiêu đề, **Save**, toàn màn hình. Banner xung đột phiên bản giữ nguyên vị trí và nội dung.
- Thanh định dạng: nút giữ cỡ cũ, khoảng cách gọn hơn, vạch chia nhóm, một hàng ở 1280px với thanh bên mặc định; hẹp hơn thì xuống hàng. Không giấu nút vào menu.
- **Trang giấy:** khung có viền trên nền trang, canh giữa, rộng tối đa 72rem gồm cột số dòng. Đoạn chữ tối đa 52rem,
  canh trái cạnh số dòng; bảng và biểu đồ dùng hết khung.

## 6. Style từ `uiux-additions.css`

Đưa bốn lớp vào `shared/styles/index.css`, nối với token đã có, không tạo bộ màu thứ hai.

| Biến trong file mẫu | Nối vào |
|---|---|
| `--ui-field-border`, `--ui-field-border-focus`, `--ui-focus-ring` | `--color-border-input`, `--color-border-focus` |
| `--ui-field-border-hover` | **Token mới**, khai cho cả 4 theme, tương phản viền ≥ 3:1 |
| `--bg-surface`, `--text-primary`, `--status-error-border` | `--color-bg-surface`, `--color-text-primary`, `--color-bg-danger` |

| Lớp | Dùng ở Notes |
|---|---|
| `.ui-field` | Ô đổi tên trên cây, ô địa chỉ liên kết |
| `.ui-focus-ring` | Dòng cây, nút menu, đường dẫn, tiêu đề note |
| `.ui-truncate` | Tên folder, đường dẫn |
| `.ui-reading-content` | Khung trang giấy, đặt bề rộng 72rem |

Khác file mẫu một chỗ: bề rộng của `.ui-reading-content` thành biến (mặc định 52rem) để khung giấy đặt 72rem.

## 7. Màn hình hẹp

Dưới 1024px hiện một cột: chưa chọn note thì cây chiếm cả màn hình, đã chọn thì trình soạn có nút **Quay lại danh
sách**. Menu trượt vẫn chứa cây như hiện nay. Đây chỉ là giữ cho dùng được, **không phải thiết kế mobile**.
Khác hiện nay: từ 768 đến 1023px không còn danh sách đứng cạnh trình soạn.

## 8. Giữ nguyên

`server/`, API, database, quyền, `domain/`, `sync/`; địa chỉ `?folder=&note=`; nút **Save**, Ctrl+S, tự lưu, xử lý
xung đột; số dòng; Tiptap và biểu đồ; bảng folder khi rê chuột lên icon Notes; font, nút viên thuốc chữ IN HOA.

## 9. Không làm đợt này

Tự lưu thay nút Save, màu olive, font mới, tìm kiếm Ctrl K, dòng xem trước nội dung (API danh sách không trả nội
dung), ngày giờ dạng "hôm qua", bỏ số dòng, menu `/`. Mỗi mục cần bạn duyệt riêng.

## 10. Yêu cầu đã ghi sẽ đổi

| Mã | Hiện tại | Đổi thành |
|---|---|---|
| NOTE-04 | Ba cột: cây folder, nội dung folder, trình soạn | Hai cột: một cây folder kèm note, trình soạn |
| NOTE-21 | Ngày giờ sau tiêu đề, căn phải; hai nút cùng dòng đường dẫn | Ngày giờ ở dòng dưới tên; hai nút cùng hàng sắp xếp; đường dẫn lên header |

## 11. File dự kiến đụng tới

- `modules/notes/`: `NotesModule.tsx`; `components/NoteTree.tsx` mới thay `FolderTree.tsx` và `NoteList.tsx`;
  `Breadcrumb.tsx`, `EditorToolbar.tsx`, `MoveDialog.tsx`, `editor.css`; `views/NoteEditor.tsx`; `store/view.ts`.
- `shared/`: `layout/ModuleFrame.tsx`, `layout/SidebarHandle.tsx`, `styles/index.css`, `styles/tokens.css`.
- Test của Notes; `brd/BRD_myPM.md`, `UI-DESIGN.md`, `docs/COMPONENTS.md`, `CHANGE_LOGS.md`, `TRACEABILITY.md`.

## 12. Rủi ro, giới hạn Cloudflare và kiểm chứng

- **Request:** mỗi folder mở thêm một lần đọc danh sách (một truy vấn đã có sẵn). Vào Notes tốn 2 request cộng số
  folder đang mở; không đổi CPU mỗi request. Người mở nhiều folder sẽ tốn hơn hiện nay, vẫn rất nhỏ so với 100.000
  request một ngày của gói Free.
- Kéo thả đổi DOM: thử tay trên trình duyệt, ngoài test.
- `ModuleFrame` dùng chung cho mọi module: mặc định không đổi, có test.
- Kiểm chứng: test viết trước cho cây mới; toàn bộ `npm test`, `npm run build`; 4 theme; 1440, 1280, 768, 390px;
  bàn phím. Chưa có thiết bị thật.
