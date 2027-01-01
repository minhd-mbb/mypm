# Notes App – Design System

Hướng thiết kế: dịu mắt, lấy cảm hứng từ Craft Docs. Nền light grey, sidebar xám-xanh, trang giấy be nổi lên như tấm card, một màu nhấn olive. Không dùng trắng hoặc đen thuần.

## 1. Bảng màu

| Token | Light | Dark | Dùng cho |
|---|---|---|---|
| `--bg` | `#F3F4F5` | `#1B1D19` | Nền ngoài ứng dụng |
| `--surface` | `#E7EAE4` | `#23261F` | Rail, sidebar, toolbar, card |
| `--paper` | `#EEE9DE` | `#2A2924` | Trang giấy editor |
| `--line` | `#CDD3CA` | `#383C33` | Viền, divider |
| `--ink` | `#2E2F2A` | `#E3E1D6` | Chữ chính |
| `--muted` | `#676B62` | `#A0A395` | Chữ phụ, icon, meta |
| `--hint` | `#8D9187` | `#7D8174` | Placeholder, gợi ý |
| `--accent` | `#55663A` | `#A7B981` | Active, link, nút chính, focus ring |
| `--accent-soft` | `#D6DDC6` | `#333B27` | Nền item đang chọn, banner |
| `--brand` | `#F26A1B` | `#F26A1B` | Chỉ cho logo |

Quy tắc:
- Tối đa 1 màu nhấn trên màn hình. Cam (brand) chỉ dùng cho logo, không dùng cho cảnh báo.
- Trạng thái active = `--accent-soft` nền + `--accent` chữ.
- Tương phản chữ chính trên `--paper` đạt chuẩn AAA ở cả 2 chế độ.

## 2. Typography

- UI: **Geist** 14px, line-height 1.5.
- Nội dung ghi chú: **Source Serif 4** 16.5px, line-height 1.6.
- Tiêu đề ghi chú: Source Serif 4, 28px, weight 600, có gạch chân `--line`.
- Dùng sentence case. Không viết IN HOA tiếng Việt có dấu (ĐOẠN, NGÀY SỬA, SAVE).

## 3. Layout

```
┌────┬──────────────┬─────────────────────────────────┐
│Rail│ Sidebar      │ Breadcrumb        • Đã lưu   ⋯  │
│56px│ 260px        │ [Banner lock inline]            │
│    │ Search Ctrl K│  ┌──────── Trang giấy ───────┐  │
│    │ Thư mục (n)  │  │ Tiêu đề (serif)           │  │
│    │ ─────────    │  │ Callout / nội dung        │  │
│    │ Danh sách    │  │ max-width 720px           │  │
│    │ note + xem   │  └───────────────────────────┘  │
│    │ trước        │                                 │
└────┴──────────────┴─────────────────────────────────┘
```

- Gộp cây thư mục và danh sách note vào **một** sidebar (thu gọn bằng `Ctrl+\`).
- Rail chỉ chứa điều hướng chính + cài đặt + avatar. Zoom/undo chuyển vào menu `⋯` hoặc phím tắt.
- Mobile (< 760px): ẩn sidebar, mở bằng drawer.

## 4. Component

| Component | Đặc tả |
|---|---|
| Note item | Tiêu đề đầy đủ (tối đa 2 dòng), 1 dòng preview, thời gian tương đối ("18:17 hôm qua"). Không cắt thành "T…". |
| Folder item | Thụt lề + chevron, số note bên phải, không dùng đường kẻ chấm. |
| Search | Ô tìm kiếm ở đầu sidebar + command palette `Ctrl K` (thư viện `cmdk`). |
| Editor | Bỏ số dòng. Bubble menu khi bôi đen + slash command `/` (Tiptap). Bỏ toolbar 20 nút. |
| Lưu | Auto-save debounce ~1s. Trạng thái "Đang lưu… / Đã lưu" cạnh breadcrumb. Bỏ nút SAVE. |
| Banner lock | Inline ở đầu editor, nền `--accent-soft`, có nút "Mở khoá". |
| Sắp xếp | Dropdown icon nhỏ thay cho 2 nút pill IN HOA. |
| Icon button | Luôn có `aria-label` + tooltip. |

## 5. Dark mode

- Bật bằng `<html data-theme="dark">`; mặc định theo `prefers-color-scheme`.
- Lưu lựa chọn của user (localStorage hoặc cài đặt tài khoản).
- Nút chuyển chế độ đặt ở header hoặc menu avatar (thay cho icon mặt trời hiện tại).
- Dark dùng nền xám-olive ấm, không dùng đen thuần; accent sáng hơn (`#A7B981`) để đủ tương phản.

## 6. Accessibility

- Focus ring: `2px solid var(--accent)`, offset 2px.
- Vùng chạm tối thiểu 36×36px.
- Landmark: `nav` (rail), `aside` (sidebar), `main` (editor), `role="status"` cho trạng thái lưu và banner lock.
