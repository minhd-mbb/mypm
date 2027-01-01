# MyPM UI/UX Implementation Plan

## Nguyên tắc
- Mỗi batch độc lập, reviewable và rollback được.
- Không trộn refactor nghiệp vụ với UI.
- Dùng component hiện tại trước khi thêm abstraction.
- Test đủ 4 theme, không chỉ Light/Dark.
- Không triển khai batch sau nếu batch trước còn regression.

## Batch 0 – Baseline and safety
**Scope:** không redesign.

- Xác nhận build, lint, typecheck và test baseline.
- Xác nhận các screenshot hiện tại là từ commit nào.
- Ghi lại 4 theme và cách chọn theme.
- Xác minh `npm run db:seed -- --reset` đang được render ở production như audit ghi nhận.
- Ghi lại workflow trọng yếu: login, list status change, Excel draft, Notes edit/save, permissions.

**Acceptance:**
- Có baseline commands và kết quả.
- Không thay đổi source.
- Có checklist regression.

## Batch 1 – Small high-value fixes
**Scope:** UX-020, UX-012, UX-013, UX-014, UX-016, UX-017, UX-021, UX-006.

Thứ tự:
1. UX-020: giới hạn UI seed/reset theo môi trường/role đúng kiến trúc hiện có.
2. UX-012: thêm icon hoặc text status ở Calendar, không chỉ màu.
3. UX-013: thêm explanatory empty/context state cho Recurring root.
4. UX-014: ellipsis + default column sizing, giữ user-customized width.
5. UX-016: Space keyboard activation đúng chuẩn.
6. UX-017: thay 10px bằng token/type scale đã thống nhất.
7. UX-021: điều chỉnh status contrast riêng Grey Paper.
8. UX-006: không render ProjectsStatus trên login.

**Acceptance:**
- Không thay domain/API/DB/auth/permissions.
- Không đổi status transition behavior.
- Test keyboard, touch fallback và 4 themes.
- Chụp before/after cho affected screens.

## Batch 2 – Input foundation
**Scope:** UX-002, UX-003.

- Audit `.field`, `DateInput`, raw inputs, raw selects.
- Bổ sung semantic input-border token vào đủ 4 theme.
- Chuẩn hóa focus ring dùng token.
- Nâng cấp/reuse Field, TextField, Select, Checkbox chỉ khi thực sự cần.
- Giữ nhãn, name, id, aria, validation, test selectors.
- Giữ nguyên DateInput commit semantics.

**Acceptance:**
- Input boundary đạt contrast mục tiêu 3:1 ở cả 4 theme.
- Text contrast đạt WCAG AA.
- Focus ring rõ, không chỉ dùng opacity thấp.
- Không đổi commit/save semantics.
- Không còn raw style drift trong các component đã migrate.

## Batch 3 – Shared interaction primitives
**Scope:** UX-004, UX-005, UX-019.

- Dùng Tooltip hiện có, không tạo tooltip library mới.
- Tạo/reuse PageHeader theo semantic structure, không ép cùng layout.
- Thêm skip link trong ModuleFrame và bảo đảm target focus được.
- Chuẩn hóa Drawer footer slot nếu component hiện tại có thể mở rộng an toàn.
- Giữ action order, permissions và destructive confirmation.

**Acceptance:**
- Keyboard access và focus return hoạt động.
- Một H1 phù hợp cho các route chính.
- Drawer actions không che nội dung trên viewport thấp.
- Không có duplicate Tooltip/PageHeader/Drawer abstractions.

## Batch 4 – Project list and dense views
**Scope:** UX-011 và các cơ hội thiết kế liên quan.

- Điều chỉnh default width cho cột Công việc.
- Tối ưu padding và width cột phụ trước khi gộp/ẩn.
- Giữ phím tắt T/P/D/C/H.
- Nếu cần ẩn cột, dùng cơ chế preference hiện có; không tự tạo persistence key mới nếu chưa thống nhất.
- Kiểm tra 1280px và 1440px.

**Acceptance:**
- Tên công việc đọc được, không tạo 3 dòng bất thường ở 1280px.
- Các thao tác nhanh vẫn hoạt động.
- Không mất thông tin hoặc thay đổi meaning cột.
- User-defined widths/order được giữ.

## Batch 5 – Notes and content reading
**Scope:** UX-018 và polish Notes.

- Giới hạn độ rộng text prose ở vùng editor, đề xuất khoảng 720–850px hoặc 75–90 ký tự tùy font.
- Table, chart, code, embedded content có thể dùng full width trong content container.
- Không thay Tiptap.
- Không đổi save behavior.
- Không đưa cmdk, font mới hoặc olive accent vào nếu chưa được duyệt riêng.

**Acceptance:**
- Nội dung dài dễ đọc trên màn rộng.
- Không làm hẹp bảng/biểu đồ không cần thiết.
- Lưu note và version conflict không đổi.

## Batch 6 – Visual polish by module
- Calendar density and navigation.
- Kanban context clarity.
- Reports filter grouping.
- Settings content alignment.
- Login branding.
- Mindmap labels and helper text.

Chỉ thực hiện những DO item có user value rõ; không làm chỉ để đạt “đẹp hơn”.

## Batch 7 – Mobile (separate approval)
**Scope:** UX-007–010.

- Thiết kế list/gantt mobile riêng.
- Toolbar/filter progressive disclosure.
- View switcher responsive.
- Touch-friendly alternative for Kanban status changes.
- Không phụ thuộc drag-only gestures.

## Test matrix

| Area | 1440 | 1280 | 768 | 390 |
|---|---:|---:|---:|---:|
| Main project list | Yes | Yes | Smoke | Smoke |
| Calendar | Yes | Yes | Smoke | Smoke |
| Gantt/Kanban | Yes | Yes | Smoke | Smoke |
| Notes | Yes | Yes | Yes | Yes |
| Reports | Yes | Yes | Yes | Yes |
| Settings/Login | Yes | Yes | Yes | Yes |

Theme matrix: Sáng, Tối, Pastel Brown, Grey Paper. Full screenshot matrix can be reduced for unchanged screens, but each changed shared component must be checked in all four themes.

## Per-batch completion report
- Files changed:
- Screens/routes affected:
- User behavior preserved:
- Tests run (exact commands/results):
- Screenshots:
- Theme checks:
- Known limitations:
- Rollback:
