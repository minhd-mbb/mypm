# Prompt cho AI agent (v0, Cursor, Claude Code, Copilot…)

Đính kèm `DESIGN.md` và `theme.css` cùng prompt dưới đây. Nên chạy theo từng giai đoạn, review sau mỗi giai đoạn.

---

## Prompt chính

```
Bạn là senior frontend engineer + product designer. Hãy redesign màn hình Notes
của ứng dụng MyPM theo design system trong DESIGN.md và token trong theme.css.

Bối cảnh:
- Người dùng: PM/dev ghi chú nhanh công việc hằng ngày, dùng nhiều giờ liên tục.
- Vấn đề hiện tại: quá nhiều màu trắng/chói, tiêu đề note bị cắt "T…", 3 cột
  chiếm ~40% màn hình, nút SAVE mâu thuẫn với chữ "Saved", toolbar 20 nút,
  editor có số dòng, chữ IN HOA tiếng Việt, banner lock nằm góc dưới phải,
  không có tìm kiếm.

Yêu cầu bắt buộc:
1. Import theme.css (hoặc chuyển token sang hệ theme hiện có, ví dụ Tailwind
   @theme / CSS variables của shadcn). KHÔNG hard-code màu; không dùng #FFF/#000.
2. Hỗ trợ light + dark mode qua thuộc tính data-theme trên <html>, mặc định theo
   prefers-color-scheme, lưu lựa chọn của user. Thay icon mặt trời hiện tại bằng
   nút chuyển chế độ.
3. Layout: rail 56px | sidebar 260px (gộp cây thư mục + danh sách note) | editor.
   Sidebar thu gọn được bằng Ctrl+\.
4. Note item: tiêu đề đầy đủ tối đa 2 dòng, 1 dòng preview, thời gian tương đối.
5. Thêm ô tìm kiếm + command palette Ctrl+K.
6. Editor: bỏ số dòng, nội dung max-width 720px trên "trang giấy" (--paper),
   font Source Serif 4; dùng bubble menu khi bôi đen + slash command "/"
   thay cho toolbar cố định.
7. Auto-save debounce 1s, hiển thị "Đang lưu… / Đã lưu" cạnh breadcrumb; bỏ nút SAVE.
8. Chuyển banner lock lên đầu editor (role="status") kèm nút "Mở khoá".
9. Sentence case cho mọi nhãn; sắp xếp dùng dropdown.
10. Chuyển zoom/undo khỏi rail vào menu "⋯".
11. Accessibility: aria-label + tooltip cho icon button, focus ring --accent,
    landmark nav/aside/main.

Giữ nguyên toàn bộ logic nghiệp vụ, API, dữ liệu và route hiện có — chỉ đổi
giao diện và tương tác. Không thêm thư viện nặng nếu dự án đã có tương đương.

Cách làm việc:
- Trước khi sửa: liệt kê file/component liên quan và kế hoạch ngắn.
- Làm theo 4 giai đoạn, dừng để tôi review sau mỗi giai đoạn:
  (1) Token + dark mode, (2) Layout + sidebar + search,
  (3) Editor + auto-save + banner, (4) Accessibility + responsive.
- Sau mỗi giai đoạn: chụp màn hình light và dark, kiểm tra tương phản,
  báo lại những gì đã đổi.
```

---

## Prompt review sau khi làm xong

```
Hãy review giao diện Notes vừa triển khai so với DESIGN.md:
- Liệt kê mọi chỗ còn hard-code màu hoặc lệch token.
- Kiểm tra tương phản WCAG ở cả light và dark.
- Kiểm tra điều hướng bằng bàn phím (Tab, Ctrl+K, Ctrl+\, Esc).
- Đánh giá theo 10 heuristic của Nielsen, mức độ 1–4, kèm cách sửa cụ thể.
```

## Gợi ý thư viện

- Sidebar, dropdown, tooltip: **shadcn/ui**
- Command palette: **cmdk**
- Editor (bubble menu, slash command): **Tiptap**
- Dark mode trong Next.js: **next-themes** (`attribute="data-theme"`)
