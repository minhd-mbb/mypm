# Kế hoạch: nút và icon, theme, form, zoom, Kanban, Today

Spec: `../specs/2026-12-13-buttons-today-zoom-theme-design.md`. Thực thi trong phiên, TDD cho phần hành vi.

1. **Icon và nút:** `shared/ui/icons.tsx` bọc icon Phosphor (mặc định 24px, `aria-hidden`, `data-icon`); đổi mọi
   import `lucide-react`; `Button` (`iconStart` thành `icon`, nằm bên phải), `ToolbarButton`, `SegmentedControl`,
   chip lọc, nút dựng tay: bỏ viền, bo tròn, chữ IN HOA; gỡ `lucide-react`.
2. **Theme và Kanban:** token `tokyo` sang mocha, nhãn Pastel Brown; khung ngoài cột Today nền tối.
3. **Form:** lớp `form-lg` cho bảng Chi tiết, thêm mới, công việc lặp lại; `MAX_DESCRIPTION_LENGTH` = 256, ô một
   dòng; migration 0016 (gộp dòng, cắt, ràng buộc; thêm `today_marks.position`).
4. **Zoom:** `shared/lib/zoom.ts` (mức, lưu), nút ở thanh bên trái và menu điện thoại; Fullscreen API.
5. **Today:** thứ tự (`PUT /api/today/order`, store `reorder`), card, cây cấp dưới, check-in, kéo thả.
6. **Kiểm thử:** `npm test`, `npm run test:db`, `npm run build`, trang thử trên trình duyệt, tài liệu, version stamp.
