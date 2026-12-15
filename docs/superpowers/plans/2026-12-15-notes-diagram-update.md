# Cập nhật biểu đồ trong Notes — kế hoạch

> **Cho người thực thi:** dùng superpowers:executing-plans, từng task theo thứ tự, test trước (xem test hỏng rồi mới viết mã).

**Mục tiêu:** khung biểu đồ viền nét đứt có màu nền; di chuyển khung trong note; đường nối cong mềm; định dạng chữ trong hình.

**Kiến trúc:** thêm trường tùy chọn vào dữ liệu `Diagram`/`Shape` (kiểm chặt trong `parseDiagram`), phép sửa mới trong
`diagramOps.ts`, giao diện nằm ở `components/diagram/`. Không thêm thư viện, không đổi API, không migration.

**Spec:** [2026-12-15-notes-diagram-update-design.md](../specs/2026-12-15-notes-diagram-update-design.md)

## Ràng buộc chung

- Lời nhắn, nhãn giao diện tiếng Việt; icon chỉ qua `src/shared/ui/icons.tsx`; nút dùng `Button`; mọi nút có tên truy cập.
- Chỉ commit khi chủ dự án yêu cầu (không commit). Cuối cùng `npm run version:stamp`, `CHANGE_LOGS.md`, `TRACEABILITY.md`, BRD.
- Vùng vẽ không bù CSS zoom (đã đo, xem spec biểu đồ mục 8).

## Cần soát kỹ

1. Biểu đồ đã lưu trước đó (không có trường mới) vẫn mở được; trường mới sai kiểu, ngoài khoảng, `null` bị từ chối.
2. Đường nối cong không lệch điểm nối ở zoom 125%; đường nối vào cùng một phía hai hình vẫn nhìn được.
3. Kéo khung chỉ thả ở cấp ngoài cùng; thả về chỗ cũ không tạo bước hoàn tác; Ctrl+Z đưa khung về chỗ cũ trong một bước.
4. Đang gõ chữ trong hình thì không bấm được hàng định dạng (bảng ẩn như hiện nay); định dạng hiện ngay cả ở ô gõ.
5. `Alt+↑/↓` ở đầu hoặc cuối note không làm gì và không báo lỗi.

---

### Task 1: Dữ liệu và phép sửa

**Files:** sửa `domain/diagram.ts`, `domain/diagramOps.ts`; test `diagram.test.ts`, `diagramOps.test.ts`, `server/notes/routes.db.test.ts`.

**Interfaces — tạo:**
- `Diagram.bg?: DiagramColor`; `Shape.bold?: true`, `italic?: true`, `underline?: true`, `ink?: DiagramColor`, `size?: number`.
- `FONT = { min: 10, max: 32, step: 2, base: 14 }` (xuất từ `diagram.ts`); `fontSize(shape): number` (vắng = `base`).
- `setBackground(d, color: DiagramColor | null): Diagram` — `null` thì xóa `bg`.
- `formatShape(d, id, patch: { bold?: boolean; italic?: boolean; underline?: boolean; ink?: DiagramColor | null; size?: number }): Diagram` — giá trị mặc định (`false`, `null`, `size` = 14) thì **xóa trường**; `size` làm tròn về số chẵn trong 10–32.
- `stepFont(d, id, direction: 1 | -1): Diagram` — đổi một bước, kẹp trong khoảng.

- [ ] Viết test: `parseDiagram` nhận biểu đồ cũ; nhận từng trường mới đúng; từ chối `bold: false`, `size: 9`, `size: 15`, `size: 33`, `ink: 'pink'`, `bg: null`, `bg: 'x'`, trường lạ; `consistent` không đổi.
- [ ] Viết test cho `setBackground`, `formatShape` (xóa trường khi về mặc định; `size: 13` → 12 hoặc 14 theo làm tròn đã chọn, ghi trong test), `stepFont` (kẹp ở 10 và 32), `duplicateObject` giữ định dạng.
- [ ] Viết test database: lưu rồi đọc lại biểu đồ có `bg` và định dạng; `size: 99` trả 400.
- [ ] Chạy test, thấy hỏng. Cài `record` có tham số trường tùy chọn (khóa vắng được, khóa có thì qua phép kiểm của nó) trong `diagram.ts`; cài ba hàm ở `diagramOps.ts`; `patchShape` giữ nguyên.
- [ ] Chạy `npx vitest run src/modules/notes/domain` và `npm run test:db`: đạt.

### Task 2: Đường nối cong

**Files:** sửa `components/diagram/LinkEdge.tsx`; tạo `components/diagram/linkPath.ts`, `linkPath.test.ts`.

**Interfaces — tạo:** `linkPath(props: { sourceX; sourceY; sourcePosition; targetX; targetY; targetPosition }): [path: string, labelX: number, labelY: number]` — đã lùi đầu đường vào nửa chấm điểm nối (chuyển `onOutline` sang file này), rồi `getBezierPath`.

- [ ] Test: đường đi từ điểm nguồn đến điểm đích, là đường cong bậc ba (`C`); điểm nhãn nằm giữa hai đầu; đầu đường lùi đúng nửa chấm theo từng hướng; nối cùng phía (đáy với đáy) vẫn ra đường hợp lệ (số hữu hạn).
- [ ] Chạy thấy hỏng; cài `linkPath`, đổi `LinkEdge` dùng nó (`getStraightPath` bỏ).
- [ ] Đường rời (`LineNode`) giữ thẳng.

### Task 3: Khung — viền nét đứt, màu nền

**Files:** sửa `components/diagram/DiagramBlock.tsx`, `colors.ts` (nếu cần), `DiagramBlock.test.tsx`.

- [ ] Test: khung có lớp viền nét đứt khi xem và khi sửa; chưa có `bg` thì không có nền; ở chế độ sửa có nút **Màu nền khung**, chọn màu thì `bg` ghi vào dữ liệu (một bước hoàn tác), chọn "Không màu" thì xóa; nút không có ở chế độ xem; nền hiển thị bằng biến màu của theme (`tintOf`).
- [ ] Cài: lớp `border-dashed`; màu viền mờ `border-line`, khi sửa hoặc chọn `border-focus`; `style.background = tintOf(bg)` cho khung; thêm nút dùng `ColorAction` (nhãn "Màu nền khung") trước nhóm nút phải.
- [ ] Chạy test đạt.

### Task 4: Định dạng chữ trong hình

**Files:** sửa `components/diagram/ObjectActions.tsx`, `ShapeNode.tsx`, `TextEdit.tsx`; tạo icon trong `shared/ui/icons.tsx` nếu thiếu (tên `TextSizeUp`, `TextSizeDown` hoặc dùng `Plus`, `Minus` kèm chữ "A" — chọn cái dùng lại được `Bold`, `Italic`, `Underline`, `Plus`, `Minus` đã có); test `DiagramCanvas.test.tsx`.

**Interfaces — tạo:** `TextFormatActions({ shape, onFormat, onStep })` trong `ObjectActions.tsx`: `ActionBar label="Định dạng chữ"` gồm **Đậm** (`aria-pressed`), **Nghiêng**, **Gạch chân**, **Màu chữ** (`ColorAction`), **Giảm cỡ chữ**, **Tăng cỡ chữ**.

- [ ] Test (vùng vẽ): chọn hình thì có thanh "Định dạng chữ"; bấm **Đậm** gọi `onChange` một lần với `bold: true`, bấm lần nữa xóa trường; **Màu chữ** chọn Tím → `ink: 'purple'`; **Tăng cỡ chữ** → `size: 16`; ở 32 nút tăng bị khóa, ở 10 nút giảm bị khóa; chữ hiển thị đúng kiểu (`font-weight`, `font-style`, `text-decoration`, `color`, `font-size`) và ô gõ chữ cùng kiểu.
- [ ] Cài: `ShapeNode` dựng `style` chữ từ `shape`; `TextEdit` nhận `style`; `Toolbar` xếp hai hàng (cột flex) trong một `NodeToolbar`.
- [ ] Chạy test đạt.

### Task 5: Di chuyển khung trong note

**Files:** tạo `components/diagram/moveBlock.ts`, `moveBlock.test.ts`; sửa `DiagramBlock.tsx`, `DiagramBlock.test.tsx`.

**Interfaces — tạo:**
- `dropIndex(blocks: { top: number; bottom: number }[], y: number): number` — chỉ số khe (0…n) gần `y` nhất, theo trung điểm từng khối.
- `moveTopLevel(editor: Editor, from: number, to: number): boolean` — chỉ số khối ngoài cùng; `to` là chỉ số khe; chuyển khối bằng một giao dịch có `closeHistory`, khối giữ chọn (`NodeSelection`); trả `false` khi không đổi chỗ (`to === from` hoặc `to === from + 1`).

- [ ] Test `dropIndex`; test `moveTopLevel` với trình soạn thật (3 đoạn và 1 biểu đồ): lên, xuống, về chỗ cũ trả `false` và không thêm bước hoàn tác, một `undo` trả lại thứ tự cũ.
- [ ] Test giao diện: có nút **Di chuyển biểu đồ** ở cả chế độ xem và sửa, đứng liền trước nút **Sửa biểu đồ**; `Alt+ArrowUp` khi nút có focus dời khung lên một khối, ở đầu thì không đổi; kéo nút (bằng sự kiện con trỏ, `dropIndex` mô phỏng) hiện đường chỉ báo `data-drop-line` rồi thả thì dời.
- [ ] Cài: nút bằng `Button` + icon `GripVertical`; `onPointerDown` bắt con trỏ, `pointermove` tính khe từ `getBoundingClientRect` của các con của `editor.view.dom`, `pointerup` gọi `moveTopLevel`; hủy khi `pointercancel` hoặc `Esc`; đường chỉ báo là phần tử tuyệt đối trong vùng soạn thảo.
- [ ] Chạy test đạt.

### Task 6: Kiểm trình duyệt, tài liệu, toàn bộ test

- [ ] Chạy API thử (`e2e-api.ts`, database test) và máy chủ web thử trong `.superpowers/sdd/2026-12-15-notes-diagram/`; kiểm từng yêu cầu bằng chuột thật; 4 theme; zoom 100% và 125%; lưu rồi tải lại; biểu đồ cũ mở được. Dừng chính các tiến trình đã mở, khôi phục `.claude/launch.json`.
- [ ] Cập nhật BRD (NOTE-09…13 và mục mới), `TRACEABILITY.md`, `CHANGE_LOGS.md`, `npm run version:stamp`.
- [ ] `npx tsc -b`, `npm test`, `npm run test:db`, `npm run build`: đạt.
