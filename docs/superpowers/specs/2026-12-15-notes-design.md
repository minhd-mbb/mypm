# Thiết kế: Notes

| | |
|---|---|
| Ngày | 2026-12-15 |
| Yêu cầu | REQ-20261215-01 |
| Trạng thái | Chủ dự án duyệt ngày 2026-12-15 |

Mục đánh dấu **(AI chọn)** là quyết định tôi tự đặt để lấp chỗ trống, chủ dự án xem và sửa nếu cần.

## 1. Mục đích và phạm vi

Khu ghi chép riêng của từng người, tổ chức và truy cập như folder trên Windows.

Yêu cầu của chủ dự án:

- Có icon **Notes** ở cột trái; menu của icon có submenu đi thẳng tới các folder.
- Note của ai chỉ người đó truy cập và dùng được.
- Folder tối đa 3 cấp (folder gốc **Notes** không tính; note đặt được ở gốc và ở mọi cấp).
- Soạn thảo WYSIWYG, có bảng.
- Mỗi note có tiêu đề và nội dung.
- Tự lưu sau 15 giây không thao tác, có nút **Save**.
- Bố cục ba cột, có nút toàn màn hình cho trình soạn (chốt 2026-12-15).

**Không làm lần này:** ảnh và file đính kèm (không dùng Storage, gói Free), tìm kiếm, Thùng rác, chia sẻ, xuất
file, nhãn, lịch sử phiên bản, chọn nhiều mục, sao chép hoặc nhân đôi, dùng khi mất mạng, tối ưu cho điện thoại.

## 2. Phương án đã cân nhắc

| Nội dung | Phương án | Đánh đổi | Chốt |
|---|---|---|---|
| Trình soạn | TipTap 3 (MIT) | Bảng dùng được ngay; thêm vài gói | **Chọn** (2026-12-15) |
| | Lexical 0.54 (MIT) | Gọn hơn, còn bản 0.x, phải tự dựng phần lớn thao tác bảng | Không |
| | Tự viết bằng `contentEditable` | Không thêm thư viện, nhưng phải xử lý HTML thô (trái `CODING_STANDARD_AI.md` 6.3) | Loại |
| Menu folder | Radix DropdownMenu | Thêm một thư viện cùng họ đang dùng; submenu và bàn phím có sẵn | **Chọn** (2026-12-15) |
| | Tự viết trên Popover | Không thêm thư viện, phải tự làm bàn phím và submenu | Không |
| Bố cục | Trình soạn chiếm cả vùng phải | Giống File Explorer hơn, đổi note phải quay ra | Không |
| | Ba cột, có toàn màn hình | Đổi note nhanh; vùng soạn hẹp hơn, bù bằng toàn màn hình | **Chọn** (2026-12-15) |

## 3. Giao diện

### 3.1. Cột trái (rail)

- Module mới `notes`, nhãn **Notes**, đứng dưới Free mindmap **(AI chọn)**.
- **Đổi ngày 2026-12-15 (chủ dự án):** bấm icon vào thẳng folder gốc. Rê chuột lên icon hiện bảng **chỉ gồm folder cấp
  1** (không có gốc, không có cấp sâu hơn); chọn folder nào thì mở Notes tại đó. Bàn phím: mũi tên phải hoặc xuống mở
  bảng, `Esc` đóng. Chưa có folder thì chỉ hiện nhãn tên. Màn cảm ứng chạm là vào Notes. Bản đầu (menu bấm có submenu
  3 cấp) đã bỏ.
- Màn hẹp (menu trượt): icon là liên kết thường tới `/notes`, cây folder nằm ngay trong menu.

### 3.2. Ba cột

```
┌──┬ Folder ──────┬ Notes / Công việc ┬──────────────────────────────┐
│  │ ▾ Notes      │ [FOLDER] [NOTE]   │ Tiêu đề note      [SAVE] [⛶] │
│  │  ▾ Công việc │ [Tên | Ngày sửa]  │ B I U S  H▾  • 1. ☑  ▦       │
│  │    ▸ 2026    │ 📁 2026        ⋯  │                              │
│  │  ▸ Cá nhân   │ 📄 Việc tuần   ⋯  │ Nội dung…                    │
└──┴──────────────┴───────────────────┴──────────────────────────────┘
```

**Cột 1, cây folder:** thanh bên của `ModuleFrame` (kéo rộng, ẩn hiện như module khác). Gốc tên **Notes**, vẽ bằng
`TreeGuides`; đóng mở nhánh nhớ trên trình duyệt.

**Cột 2, nội dung folder đang chọn:**

- Đường dẫn phân cấp bấm được, ví dụ `Notes / Công việc / 2026`.
- Nút **Folder mới** (ẩn khi đang ở cấp 3) và **Note mới**.
- Folder con trước, note sau. Gốc chỉ hiện nội dung ở gốc, không gom mọi note.
- Bấm một lần: folder thì đi vào, note thì mở ở cột 3 **(AI chọn**, khác Windows là bấm đúp**)**.
- Sắp theo **Tên** hoặc **Ngày sửa** (mặc định, mới trước), nhớ trên trình duyệt **(AI chọn)**.
- Độ rộng kéo được 200–480px, mặc định 288px, dùng `ResizeHandle`.

**Cột 3, trình soạn:**

- Ô tiêu đề, nút **Save**, nút toàn màn hình.
- Toàn màn hình phủ kín cửa sổ (như view Excel); bấm lại hoặc Esc để thu về. Esc đóng menu hay hộp thoại đang mở
  trước.
- Chưa chọn note: trạng thái rỗng kèm nút **Note mới**.
- **Thêm ngày 2026-12-15 (chủ dự án):** vùng gõ có nền riêng (`--color-bg-editor`), khác các vùng xung quanh; bên trái
  có cột số dòng. Một số cho mỗi dòng gõ Enter (đoạn, tiêu đề, mục danh sách), xuống dòng mềm, dòng khối mã, đường kẻ
  và hàng bảng; đoạn dài tự xuống dòng không thêm số.

**Màn hẹp dưới 768px:** hiện một cột, danh sách hoặc trình soạn (có nút quay lại), để không vỡ giao diện. Chưa nghiệm
thu 375px.

### 3.3. Thao tác với folder và note

| Thao tác | Cách làm |
|---|---|
| Tạo folder | Nút **Folder mới** trong folder đang chọn; ô tên mở sẵn, tên mặc định `Folder mới` |
| Tạo note | Nút **Note mới**; mở ngay ở cột 3, con trỏ ở ô tiêu đề |
| Đổi tên | Menu `⋯` → **Đổi tên** (sửa tại chỗ); note còn đổi được ở ô tiêu đề |
| Di chuyển | Kéo thả vào folder ở cột 1 hoặc cột 2; hoặc `⋯` → **Chuyển tới…** (hộp thoại chọn folder, dùng được bằng bàn phím) |
| Xóa | `⋯` → **Xóa**, có hộp xác nhận; folder có nội dung thì nêu số folder con và note sẽ bị xóa theo. **Xóa hẳn, không hoàn tác** |

- Bấm chuột phải lên một dòng mở cùng menu `⋯` **(AI chọn)**.
- Folder đích không hợp lệ (chính nó, folder con của nó, hoặc làm quá 3 cấp) thì không nhận thả và bị mờ trong hộp
  thoại.
- Cho phép trùng tên trong cùng folder **(AI chọn**, Windows thì chặn**)**.
- Tiêu đề note được để trống, danh sách hiện `Không có tiêu đề`. Tên folder không được trống **(AI chọn)**.

### 3.4. Soạn thảo **(AI chọn bộ chức năng)**

Đoạn văn, tiêu đề H1–H3, đậm, nghiêng, gạch chân, gạch ngang, danh sách chấm, danh sách số, danh sách việc có ô đánh
dấu, trích dẫn, khối mã, liên kết, đường kẻ, hoàn tác và làm lại, phím tắt chuẩn.

Bảng: chèn 3×3 có dòng tiêu đề, thêm và xóa dòng, cột, gộp và tách ô, bật tắt dòng tiêu đề, xóa bảng, kéo đổi độ
rộng cột. Dán bảng từ Excel hoặc Word giữ được cấu trúc.

Không có: ảnh, màu chữ, tô nền, căn lề, chọn font. Dán từ web thì phần ngoài danh sách trên bị bỏ.

### 3.5. Lưu

- Dùng bộ tự lưu sẵn có (`shared/lib/autosave.ts`): lưu sau **15 giây** không sửa; gõ liên tục thì muộn nhất 60 giây
  **(AI chọn)**.
- **Save** hoặc `Ctrl+S` lưu ngay; lưu xong báo ở thanh trạng thái (`FooterNotice`).
- Lưu ngay khi đổi note, ẩn hoặc đóng trang, đăng xuất. Note trên 60 KB không gửi kịp được lúc đóng trang: trình
  duyệt hỏi trước khi đóng.
- Thanh trạng thái hiện `Saved`, `Thay đổi chờ lưu (còn n giây)`, `Đang lưu…`, `Chưa lưu được`.
- Note đã bị sửa hoặc xóa ở nơi khác thì không ghi đè: báo ở trên trình soạn và cho **Tải lại** (bỏ thay đổi đang có
  ở đây; muốn giữ thì chép ra trước).
- Chuyển note sang folder khác không đổi ngày sửa và không gây xung đột với bản đang soạn **(AI chọn)**.

### 3.6. Địa chỉ

| URL | Màn hình |
|---|---|
| `/notes` | Folder gốc |
| `/notes?folder=<id>` | Một folder |
| `/notes?folder=<id>&note=<id>` | Note đang mở (`folder` vắng là gốc) |

Tải lại trang mở đúng chỗ. Tham số sai định dạng hoặc trỏ tới thứ không tồn tại thì bị loại khỏi URL và báo ngắn.

### 3.7. Component

| Component | Nơi đặt | Ghi chú |
|---|---|---|
| `Menu` (**mới, dùng chung**) | `shared/ui/` | Trên Radix DropdownMenu. Thuộc tính: `trigger`, `label`, `items` (`id`, `label`, `icon`, `tone`, `onSelect`), `align`. Dùng cho menu `⋯` (menu rail đổi sang bảng rê chuột, riêng module) |
| Cây folder, danh sách, đường dẫn, trình soạn, thanh định dạng, hộp chọn folder | `modules/notes/` | Riêng module |
| `ModuleFrame`, `TreeGuides`, `ResizeHandle`, `Dialog`, `ToolbarButton`, `Button`, `SegmentedControl`, `EmptyState`, `Tooltip`, `FooterNotice`, float message | đã có | Dùng lại |

`ModuleDefinition` thêm thuộc tính tùy chọn để module đưa menu riêng lên rail.

## 4. Dữ liệu (migration `0019_notes`)

`note_folders`: `id`, `user_id`, `parent_id` (trống là ở gốc), `name`, `created_at`, `updated_at`.

`notes`: `id`, `user_id`, `folder_id` (trống là ở gốc), `title`, `content` (`jsonb`), `version`, `created_at`,
`updated_at`.

- Khóa ngoại ghép `(folder_id, user_id)` và `(parent_id, user_id)` để database chặn việc trỏ sang folder người khác.
- Xóa folder hay user thì xóa theo (`ON DELETE CASCADE`).
- `CHECK` độ dài tên và tiêu đề; index theo `(user_id, folder)`.
- Thu hồi quyền của `anon`, `authenticated` như các bảng trước. Có `0019_notes.down.sql`.
- Tạo, chuyển folder khóa theo người dùng trong transaction (`pg_advisory_xact_lock`), để hai thao tác cùng lúc
  không tạo vòng lặp hay quá 3 cấp.

**Nội dung note** lưu dạng JSON của trình soạn, không lưu HTML. Hàm kiểm thuần ở `modules/notes/domain/` (server dùng
chung, không kéo TipTap lên server) chỉ nhận loại khối, định dạng và thuộc tính trong danh sách cho phép, giới hạn độ
sâu lồng; liên kết chỉ `https:`, `http:`, `mailto:`.

**Giới hạn (AI chọn):** mỗi người tối đa 200 folder, 1.000 note; nội dung một note 200 KB; tiêu đề 200 ký tự; tên
folder 100 ký tự.

## 5. API `/api/notes`

| Method, đường dẫn | Việc |
|---|---|
| `GET /folders` | Mọi folder của mình, kèm số note trực tiếp |
| `POST /folders` | Tạo (`id`, `parentId`, `name`) |
| `PATCH /folders/:id` | Đổi tên hoặc chuyển cha |
| `DELETE /folders/:id` | Xóa cùng nội dung |
| `GET /?folder=<id\|root>` | Danh sách note: `id`, `title`, `updatedAt`, không kèm nội dung |
| `POST /` | Tạo (`id`, `folderId`) |
| `GET /:id` | `title`, `content`, `folderId`, `version` |
| `PUT /:id` | Lưu (`version`, `title`, `content`); lệch version trả 409 |
| `PATCH /:id` | Chuyển folder |
| `DELETE /:id` | Xóa |

Mã trả: 400 dữ liệu sai, 404 không có hoặc không phải của mình, 409 xung đột hoặc vi phạm quy tắc (quá cấp, quá số
lượng), 413 quá lớn. Tạo lại cùng `id` trả bản đã có (gửi lại an toàn).

## 6. An toàn thông tin

- Mọi câu lệnh lọc theo chủ từ phiên, **kể cả Superadmin**; không nhận `userId` từ client. Viewer vẫn dùng note của
  mình.
- Ghi chỉ từ đúng origin, JSON, có giới hạn thân request, theo các chốt sẵn có.
- Không chèn HTML từ dữ liệu; không log tiêu đề hay nội dung.
- **Cần biết:** nội dung không mã hóa trong database, người quản trị database đọc được. Note sẽ là dữ liệu thật trong
  khi Supabase gói Free không nên coi là có sao lưu; sao lưu là việc riêng, ngoài lần này.
- Xóa user xóa luôn note và folder của user đó (bổ sung `USR-11` trong BRD).

## 7. Cloudflare gói Free

| Giới hạn | Đánh giá |
|---|---|
| CPU 10 ms | Đường nặng nhất là lưu note 200 KB (đọc JSON, kiểm cây, ghi). **Đo khi build**; vượt thì hạ trần dung lượng. Đã đo ngày 2026-12-15 trên Node ở máy (chưa đo trên Workers): đọc JSON, kiểm cây, đóng gói với tài liệu 200 KB mất 1,3–5,6 ms, chưa tính định tuyến và truy vấn; gặp lỗi CPU (1102) khi lưu thì hạ `MAX_CONTENT_BYTES`. Danh sách note cho database đóng gói JSON như `/api/items` |
| Subrequest, kết nối | Mỗi request vài truy vấn trên một kết nối |
| 100.000 request/ngày | Tự lưu tối đa một request mỗi 15–60 giây cho note đang sửa |
| Bộ nhớ 128 MB | Thân request tối đa khoảng 250 KB |
| Kích thước bundle | TipTap chỉ nằm ở web, tải khi mở Notes; không vào mã Worker |
| Supabase 500 MB | Note thường vài KB; trần lý thuyết 200 MB mỗi người, chấp nhận với quy mô hiện tại |

## 8. Thư viện mới

`@tiptap/react`, `@tiptap/pm`, `@tiptap/core`, `@tiptap/starter-kit`, `@tiptap/extension-table`,
`@tiptap/extension-list` (danh sách việc), `@radix-ui/react-dropdown-menu`. Tất cả MIT.

## 9. Tiêu chí nghiệm thu

| Mã | Tiêu chí |
|---|---|
| NOTE-01 | Rail có icon Notes; bấm vào tới folder gốc, rê chuột hoặc phím mũi tên hiện và chọn được folder cấp 1 |
| NOTE-02 | Người dùng A không đọc, sửa, xóa, chuyển được folder hay note của B, kể cả Superadmin (API trả 404) |
| NOTE-03 | Tạo được folder cấp 1–3; cấp 4 bị chặn ở giao diện và API, kể cả khi chuyển folder có con |
| NOTE-04 | Ba cột: tạo, đổi tên, chuyển (kéo thả và hộp thoại), xóa folder và note; đường dẫn và sắp xếp đúng |
| NOTE-05 | Soạn đủ định dạng mục 3.4 và bảng; tải lại trang nội dung giữ nguyên |
| NOTE-06 | Mỗi note có tiêu đề và nội dung; dán nội dung lạ không tạo ảnh, script hay liên kết `javascript:` |
| NOTE-07 | Ngừng gõ 15 giây thì tự lưu; **Save** và `Ctrl+S` lưu ngay; bản đã sửa nơi khác không bị ghi đè |
| NOTE-08 | Nút toàn màn hình phủ kín cửa sổ, Esc thu về, không mất nội dung đang soạn |

## 10. Kiểm thử và phát hành

- TDD. Quy tắc (cấp folder, kiểm nội dung) và store: Vitest; màn hình: React Testing Library; API và quyền: `test:db`
  trên database local `_test`.
- jsdom không dựng bố cục: kéo thả, kéo rộng cột bảng, toàn màn hình phải kiểm trên trình duyệt thật, **không** tạo
  dữ liệu trên Supabase (localhost đang trỏ vào đó): chạy thử với database local.
- Cập nhật BRD (mục mới 3.23, URL, `USR-11`), `TRACEABILITY.md`, `CHANGE_LOGS.md`, `docs/COMPONENTS.md`,
  `UI-DESIGN.md` (component `Menu`, icon), version stamp.
- **Phát hành:** chủ dự án chạy `db:migrate` trên Supabase trước khi push.

## 11. Để người viết mã tự quyết

Cách chia file trong module, CSS của vùng soạn (theo token, đủ 4 theme), biểu tượng Phosphor cụ thể, chi tiết hiệu
ứng kéo thả.
