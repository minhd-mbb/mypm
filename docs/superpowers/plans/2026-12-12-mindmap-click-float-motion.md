# Mindmap và float message — kế hoạch

> Thực hiện trong phiên bằng `superpowers:executing-plans`. Không commit khi chủ dự án chưa yêu cầu.

**Spec:** [thiết kế](../specs/2026-12-12-mindmap-click-float-motion-design.md).

## Review Focus

- Bấm node lá, node gốc MyPM: không lỗi, không mở bảng.
- Bấm node đang mở: không đóng.
- Đang lọc: chỉ mở khi còn cấp con khớp bộ lọc.
- Nút bút, nút +, −, ô sửa tên: không kéo theo việc mở nhánh ngoài ý.

## Task 1: Mindmap

- [ ] Test `MindmapView.test.tsx`: bấm node mở cấp dưới, không đổi URL; bấm lại vẫn mở; nút bút mở chi tiết; nút
      "Mở đến" `aria-pressed` theo cấp sâu nhất.
- [ ] `MindCard` (nút bút, `onDetail`), `MindmapView` (`onNodeClick`, `active`), `OpenToButtons` (`active?`).

## Task 2: float message

- [ ] Test `shared/styles/floatMotion.test.ts`: khối giảm chuyển động không tắt `.float-message`; trượt từ mép phải.
- [ ] `index.css`: bỏ khối tắt; `UI-DESIGN.md`, `docs/COMPONENTS.md`.
