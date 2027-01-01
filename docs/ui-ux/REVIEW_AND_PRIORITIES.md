# Review UI/UX Audit — MyPM

Ngày review: 2027-01-01  
Nguồn: `UI_UX_AUDIT.md`, `COMPONENT_INVENTORY.md` do Claude Code tạo.  
Phạm vi review: đánh giá logic đề xuất và ưu tiên; chưa kiểm chứng lại source code hoặc screenshot gốc độc lập.

## 1. Kết luận điều hành

Audit có chất lượng tốt và có ích để lập kế hoạch. Điểm mạnh:
- Có bằng chứng, đường dẫn file và mức độ ảnh hưởng.
- Phân biệt lỗi UX với cơ hội thiết kế.
- Nhận diện đúng ranh giới `domain/`, `store/`, `sync/` và shared UI.
- Ghi rõ các workflow nhạy cảm như DateInput commit, Excel draft, kéo thả, quyền, URL state và lưu Notes.
- Không tự ý thay đổi source trong giai đoạn audit.

Tuy nhiên, không nên triển khai nguyên xi toàn bộ roadmap. Cần:
1. Xử lý vấn đề an toàn và khả năng nhận biết trước.
2. Sửa lỗi layout có bằng chứng trước khi tái cấu trúc component diện rộng.
3. Mở rộng component dùng chung dựa trên component hiện có, không tạo thêm abstraction không cần thiết.
4. Giữ 4 theme, không chỉ kiểm thử Light/Dark.
5. Không thay đổi kiểu nút, ngôn ngữ UI hoặc hành vi lưu nếu chưa được chủ dự án phê duyệt.

## 2. Thứ tự ưu tiên đã hiệu chỉnh

### P0 – Xử lý trước các thay đổi thẩm mỹ
| Mục | Việc cần làm | Lý do | Điều kiện |
|---|---|---|---|
| UX-020 | Ẩn hoặc giới hạn lệnh seed/reset ở production | Nguy cơ thao tác dữ liệu không phù hợp | Xác minh môi trường và quyền; không thay đổi seed logic |
| UX-012 | Thêm dấu hiệu trạng thái ngoài màu ở Calendar | Accessibility và khả năng nhận biết trên touch | Không làm nhãn bị chật; test các trạng thái |
| UX-011 | Cải thiện bề rộng cột tên công việc ở 1280px | Ảnh hưởng danh sách sử dụng thường xuyên | Không gộp/ẩn cột mặc định nếu chưa duyệt |
| UX-002 | Tăng độ nhận biết viền input | Input khó nhận biết | Đo contrast thực tế trên đủ 4 theme |

### P1 – Chuẩn hóa nền tảng và sửa lỗi có tác động rõ
| Mục | Việc cần làm | Lưu ý |
|---|---|---|
| UX-003 | Chuẩn hóa Field/TextField/Select | Reuse `.field`, `DateInput`, `Button`; tránh tạo component trùng |
| UX-014 | Ellipsis đúng và điều chỉnh default width Excel | Không ghi đè chiều rộng người dùng đã tùy chỉnh |
| UX-013 | Giải thích phạm vi dữ liệu Recurring ở root | Không đổi scope/query |
| UX-006 | Ẩn ProjectsStatus ở login | Chỉ thay điều kiện render |
| UX-021 | Sửa contrast Grey Paper cho hai status | Kiểm thử cả text và badge states |
| UX-016 | Hỗ trợ Space cho Gantt role=button | Tránh double trigger với Enter |
| UX-017 | Tăng cỡ chữ nhãn cấp lên tối thiểu theo guideline | Kiểm tra density và overflow |

### P2 – Cải thiện tính nhất quán
| Mục | Việc cần làm | Lưu ý |
|---|---|---|
| UX-004 | Chuyển `title=` sang Tooltip | Chỉ nơi có nội dung trợ giúp thực sự; không tooltip mọi icon |
| UX-005 | PageHeader và skip link | Không ép tất cả màn hình có cùng header; mỗi route cần một H1 có ý nghĩa |
| UX-019 | Chuẩn hóa Drawer footer actions | Giữ nguyên thứ tự, quyền và semantics Save/Reset/Delete |
| UX-015 | Cải thiện đọc mô tả dài | Chỉ wrap khi hiển thị; giữ dữ liệu một dòng, không cho Enter nếu backend/schema chưa hỗ trợ |
| UX-001 | Xác minh date locale | Chưa thay DateInput cho đến khi tái hiện trên máy dùng thực tế |

### P3 – Sau khi nền tảng ổn định
- UX-007 đến UX-010: mobile responsive và touch workflows.
- DO-02 đến DO-12: visual polish theo mức độ hữu ích.
- UX-018: giới hạn độ rộng nội dung Notes; cần kiểm tra bảng, biểu đồ, mindmap và editor embeds.

## 3. Phản biện các đề xuất có thể làm UI đẹp hơn nhưng UX kém đi

### 3.1 Không gộp hoặc ẩn cột Chuyển và Trạng thái ngay
Hai cột có thể nhìn tương tự nhưng chưa chắc cùng nghĩa nghiệp vụ. Gộp có thể:
- Làm mất khả năng scan nhanh.
- Làm thay đổi mental model của user.
- Giảm khả năng thao tác nhanh bằng phím T/P/D/C/H.
- Tạo thêm menu hoặc click để truy cập hành động.

**Đề xuất:** trước tiên tăng min-width cho cột Công việc, giảm padding/width các cột ít quan trọng và cho phép user tự ẩn cột nếu tính năng hiện tại hỗ trợ. Chỉ gộp sau usability test và phê duyệt.

### 3.2 Không biến mọi toolbar thành menu “Thêm”
Ẩn công cụ giúp giao diện gọn nhưng tăng số lần click và giảm discoverability. Đặc biệt với người dùng sử dụng hằng ngày.

**Đề xuất:** giữ visible các hành động thường dùng; gom hành động ít dùng vào overflow menu. Chỉ responsive-collapse ở breakpoint hẹp. Desktop không nên bị thu gọn chỉ để trông tối giản.

### 3.3 Không áp dụng cùng một layout cho mọi module
Audit đã ghi nhận module Dự án, Notes, Mindmap, Báo cáo và Settings có nhu cầu khác nhau.

**Đề xuất:** thống nhất token, typography, component state, PageHeader semantics và interaction conventions; giữ layout chuyên biệt theo task.

### 3.4 Không giảm tương phản để đạt vẻ “Premium”
DO-02 đề xuất giảm viền và phân lớp bằng nền. Có thể tinh tế hơn nhưng hiện tại app có 4 theme và nhiều màn hình dữ liệu.

**Đề xuất:** phân lớp bằng cả surface + border. Không làm mất ranh giới giữa panel, input và vùng tương tác. Không giảm contrast của focus ring hoặc component boundary dưới mức cần thiết.

### 3.5 Không thay toàn bộ nút pill / chữ IN HOA ngay
Đây là quy ước sản phẩm đã được chốt trước đó theo audit. Thay đổi có thể tạo cảm giác mới nhưng gây thiếu nhất quán và phá nhận diện nội bộ.

**Đề xuất:** giữ pill và casing hiện tại ở đợt đầu. Giảm visual weight bằng phân cấp primary/secondary/ghost, không phải bằng cách thay toàn bộ hình dạng.

### 3.6 Không thay Save thủ công bằng Auto-save chỉ vì Notes trông hiện đại hơn
Đây là thay đổi hành vi, có thể tác động:
- Thời điểm ghi dữ liệu.
- Conflict giữa phiên bản.
- Trạng thái offline/lỗi lưu.
- Kỳ vọng của người dùng.

**Đề xuất:** giữ cơ chế lưu hiện tại. Nếu muốn auto-save, lập change request riêng, thiết kế trạng thái Saving/Saved/Failed và kiểm thử xung đột trước.

### 3.7 Không thay font toàn ứng dụng trong đợt đầu
Đổi font có thể gây thay đổi line wrapping, chiều cao bảng, vị trí nút và hiệu suất tải.

**Đề xuất:** trước tiên chuẩn hóa type scale bằng font hiện có. Chỉ thay font sau khi so sánh screenshot và đo ảnh hưởng.

### 3.8 Không gom mọi bảng thành một DataTable
Inventory đã nêu các bảng ListView, SheetView, GanttView, CheckInGrid và RecurringWeek có interaction khác nhau.

**Đề xuất:** chỉ chuẩn hóa token, header typography, focus, density và common cell primitives. Không trừu tượng hóa drag/drop, spreadsheet editing hoặc timeline thành một table chung.

### 3.9 Không sửa UX-001 khi chưa tái hiện
`input[type=date]` phụ thuộc locale/browser. Máy đặt tiếng Việt có thể hiển thị đúng.

**Đề xuất:** kiểm tra trên máy người dùng và browser thực tế trước. Không overlay text lên date input nếu chưa chứng minh cần thiết.

### 3.10 Không đưa mobile redesign vào cùng đợt desktop
Audit cho biết mobile hiện chưa nằm trong scope đã thống nhất.

**Đề xuất:** giữ mobile là workstream riêng. Tuy nhiên, không để những thay đổi desktop mới làm mobile tệ hơn; smoke-test ở 390px sau mỗi batch.

## 4. Những điểm tốt phải bảo toàn

- 4 theme: Sáng, Tối, Pastel Brown, Grey Paper.
- Semantic tokens và mapping Tailwind hiện tại.
- Phosphor icon family.
- `EmptyState`, `Dialog`, `Tooltip`, `Drawer`, `SaveStatus`.
- Keyboard behavior của Excel, Kanban, Gantt, Calendar, Mindmap.
- `DateInput` commit semantics.
- `SheetDraftGuard`, draft/paste/arrow-key behavior.
- `useStatusChange` và confirm khi đổi trạng thái cha.
- Tiptap, note save/version conflict behavior.
- URL parameters, localStorage keys và user column preferences.
- `useRightsOf`, `canAccess` và mọi điều kiện permission.
- Module boundary và lazy loading.

## 5. Câu hỏi cần chủ dự án quyết định

1. UX-011: có cho phép user ẩn cột hay chỉ điều chỉnh width mặc định?
2. UX-015: mô tả có được phép lưu newline hay chỉ wrap khi hiển thị? Khuyến nghị chỉ wrap.
3. UX-001: browser và locale thực tế trên máy user có hiện sai ngày không?
4. UX-007–010: mobile có trở thành scope bắt buộc trong giai đoạn tiếp theo không?
5. DO-09: có chủ trương thống nhất ngôn ngữ nhãn không? Không tự dịch hàng loạt.

## 6. Kết luận

Phương án tối ưu là **evolve, not replace**: cải thiện nền tảng đang có, xử lý các vấn đề đã chứng minh, giữ các interaction quen thuộc và chỉ thay đổi visual conventions sau khi có phê duyệt.
