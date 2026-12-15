# Biểu đồ Notes vòng 5: Lên/Xuống, zoom, Textbox - Kế hoạch

> Thực thi trong phiên (`executing-plans`), TDD, không commit.

**Spec:** [2026-12-15-notes-diagram-textbox-design.md](../specs/2026-12-15-notes-diagram-textbox-design.md)

## Ràng buộc chung

- Chỉ commit khi chủ dự án yêu cầu; không chạy lệnh ghi lên Supabase; test DB chỉ trên database `_test` local.
- Mỗi `focus-visible:ring-focus` phải có `focus-visible:ring-offset-surface`.
- Không thêm thư viện; icon mới chỉ thêm vào `shared/ui/icons.tsx`.

## Task 1: Nút Lên/Xuống thay kéo-thả

Files: `components/diagram/DiagramBlock.tsx`, `DiagramBlock.test.tsx`, `moveBlock.ts`, `moveBlock.test.ts`, `shared/ui/icons.tsx`.

- Test trước: hai nút **Di chuyển lên** và **Di chuyển xuống** nằm liền trước **Sửa biểu đồ** (xem và sửa); bấm Lên ở khối giữa thì dời một dòng, một bước hoàn tác; **Lên** khóa khi khung ở đầu note, **Xuống** khóa khi ở cuối (khối cuối là khối trước dòng trống cuối); `Alt`+`↑`/`↓` vẫn chạy; không còn nút **Di chuyển biểu đồ**, không còn `[data-drop-line]`.
- Làm: bỏ drag, `drop` state, portal, effect `Esc`; bỏ `dropIndex` và test của nó. Dùng `moveTopLevel(editor, i, i-1)` và `(i, i+2)`. Icon `ArrowUp`, `ArrowDown` đã có.

## Task 2: Zoom trong khung

Files: `DiagramBlock.tsx`, `DiagramCanvas.tsx` (+ test), `shared/ui/icons.tsx` nếu thiếu icon.

- Test trước (`DiagramBlock.test.tsx`/`DiagramCanvas.test.tsx`): ba nút **Phóng to**, **Về 100%**, **Thu nhỏ** ở thanh khung, cả khi xem lẫn sửa; bấm thì gọi `zoomIn/zoomOut/zoomTo(1)` trên React Flow; zoom không gọi `onChange` (dữ liệu không đổi); khóa ở 0,25 và 2.
- Làm: `DiagramCanvas` nhận tín hiệu zoom (như `fitSignal`) hoặc lộ `ref` điều khiển; `minZoom 0.25`, `maxZoom 2`. Không bù CSS zoom.

## Task 3: Dữ liệu Textbox

Files: `domain/diagram.ts`, `diagramOps.ts` (+ test), `server/notes/routes.db.test.ts`.

- Test trước: `texts` tùy chọn; ô đúng `{id,x,y,w,text}` + định dạng/`bg` tùy chọn được nhận; `w` ngoài 40–600, chữ quá 200 hay có NUL, khóa lạ, quá 100 ô, mã trùng với hình/đường đều bị từ chối; biểu đồ cũ vẫn hợp lệ.
- Ops: `addText(d, center) → {diagram, id}`, `moveText`, `resizeText(d,id,w)`, `patchText(d,id,{text,bg})`, `formatText`, `stepTextFont`, `duplicate/removeObject` xử lý `texts`; mảng rỗng thì xóa khóa `texts`; đã đủ 100 thì `addText` trả `null`.
- DB test: lưu note có `texts` được; giá trị sai thì 400.

## Task 4: Textbox trên khung vẽ

Files: `components/diagram/TextBoxNode.tsx` (mới), `DiagramCanvas.tsx`, `DiagramBlock.tsx`, `ObjectActions.tsx`, `shapeText.ts` (+ test).

- Test trước: nút **Textbox** thêm ô ở giữa vùng nhìn; ô hiện chữ đúng kiểu (đậm, nghiêng, gạch chân, màu, cỡ, nền); chọn ô thì có thanh **Textbox** (Màu nền ô, Nhân bản, Xóa) và hàng **Định dạng chữ**; bấm đúp để gõ, thoát thì lưu; kéo dời bám lưới, kéo mép đổi rộng; không có điểm nối; `Delete`, `Ctrl+D` chạy; xem thì không chọn được.
- Làm: node loại `text` trong React Flow; tái dùng `TextFormatActions`, `ColorAction`, `TextEdit`.

## Task 5: Kiểm, tài liệu, test toàn bộ

- Thử trình duyệt trên database test local (cổng 8799/5199 như vòng trước, không đụng Supabase): Lên/Xuống, zoom (kiểm điểm nối lệch 0 px ở các mức zoom), textbox, lưu rồi tải lại.
- BRD (NOTE-18…), `TRACEABILITY.md` (REQ-20261215-04), `CHANGE_LOGS.md`, `docs/COMPONENTS.md` chỉ khi đổi component dùng chung; `npm run version:stamp`; `npx tsc -b`, `npm test`, `npm run test:db`, `npm run build`.

## Cần soát kỹ

- Thao tác dời khung: một bước hoàn tác; ở đầu/cuối không làm gì; khối trước dòng trống cuối.
- Zoom không làm lệch điểm nối ở 125% CSS zoom; zoom không lọt vào dữ liệu.
- `texts` vắng khi rỗng; biểu đồ cũ lưu y nguyên; mã không trùng; tối đa 100 ô.
- Textbox không bị chọn/đè lên thao tác nối đường ở hình; Esc, Delete, Ctrl+D như hình.
