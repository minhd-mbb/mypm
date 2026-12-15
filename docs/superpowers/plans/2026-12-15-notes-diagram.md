# Kế hoạch: Biểu đồ trong nội dung note

> **Cho người thực hiện:** dùng `superpowers:executing-plans` (làm ngay trong phiên, theo AGENTS.md), mỗi bước đánh
> dấu `- [ ]`. TDD: `superpowers:test-driven-development`.

**Mục tiêu:** khối biểu đồ vẽ được hình, đường nối và đường rời ngay trong note.

**Cách làm:** biểu đồ là khối `diagram` trong JSON nội dung note; quy tắc ở `domain/`; vẽ bằng React Flow, tải
riêng khi note có biểu đồ.

**Công nghệ:** React, TypeScript strict, TipTap 3.35, `@xyflow/react` 13 (đã có), Vitest, Testing Library.

**Thiết kế:** [2026-12-15-notes-diagram-design.md](../specs/2026-12-15-notes-diagram-design.md) (đã duyệt).

## Ràng buộc chung

- Không thêm thư viện, không token màu mới, không component dùng chung mới, không migration, không API mới.
- Làm trên `main`; **không commit, push** khi chủ dự án chưa yêu cầu (kế hoạch không có bước commit).
- Không dùng Supabase: thử trên trình duyệt chỉ với database `_test`
  (`.superpowers/sdd/2026-12-15-notes/e2e-api.ts`, `e2e-web.mjs`, cổng 8799/5199). Không đọc `.env.local`.
- Trần: 100 hình, 100 đường rời, 200 đường nối; chữ 200 ký tự; cạnh hình 24–2000; tọa độ ±10.000; cao khung
  200–1200, mặc định 360; note 200 KB.
- Màu lưu là tên (`red`…`purple`) hoặc `null`; CSS dùng `var(--color-mind-<tên>-border)` và
  `var(--color-text-primary)`; nền là `color-mix(in srgb, <màu> 18%, transparent)`.
- Chữ giao diện tiếng Việt; nút dùng `Button`, `ToolbarButton`; icon thêm vào `src/shared/ui/icons.tsx`.
- `server/` chỉ import từ `domain/`; `domain/` không import React, TipTap hay React Flow.

## Cần soát kỹ (người review kiểm từng mục)

1. Zoom ứng dụng 75%, 125%: đường chạm đúng điểm nối, kéo nối và kéo đổi cỡ đi theo con trỏ. (Task 1, 11)
2. Dữ liệu biểu đồ không hợp lệ (dán từ ngoài, lỗi mã): không bị lặng lẽ bỏ rồi lưu đè thành note mất biểu đồ;
   phải báo không lưu được. (Task 4)
3. `Esc`, `Delete`, `Backspace` trong biểu đồ không thoát toàn màn hình note, không xóa chữ hay cả khối. (Task 10)
4. Đối tượng đang chọn biến mất (hoàn tác, tải lại do xung đột): bảng nổi ẩn, không lỗi. (Task 6)
5. Chạm trần số đối tượng: nút thêm bị khóa và nói lý do, không im lặng. (Task 6)

## Cấu trúc file

| File (dưới `src/modules/notes/`) | Việc |
|---|---|
| `domain/diagram.ts` | Kiểu, hằng, `parseDiagram`, `anchorPoint` |
| `domain/diagramOps.ts` | Thêm, sửa, xóa, đổi cỡ (hàm thuần) |
| `components/diagram/diagramNode.ts` | Khối TipTap, lệnh chèn, chép dán |
| `components/diagram/DiagramBlock.tsx` | Khung: xem/sửa, thanh khung, chiều cao, toàn màn hình, phím |
| `components/diagram/DiagramCanvas.tsx` | React Flow: dựng node, edge, nối, kéo (tải lazy) |
| `components/diagram/ShapeNode.tsx`, `LinkEdge.tsx`, `LineNode.tsx` | Vẽ từng loại đối tượng |
| `components/diagram/ObjectActions.tsx` | Nội dung các bảng nổi |

Test đặt cạnh file. Lệnh chạy một file: `npx vitest run <đường dẫn>`.

---

## Task 1: Thử CSS zoom với React Flow (mã tạm, xóa sau)

**File:** tạm `zoom-probe.html`, `src/zoom-probe.tsx` ở gốc repo; không cần API, database.

**Kết quả cho task sau:** quyết định ghi vào sổ tiến độ: có cần `zoom: 1 / appZoom` trên vùng vẽ kèm
`viewport.zoom = appZoom` hay không.

- [ ] Dựng 2 node có 4 `Handle`, 1 edge thẳng, `ConnectionMode.Loose`; chạy `e2e-web.mjs`, mở
  `http://127.0.0.1:5199/zoom-probe.html`.
- [ ] Với `document.documentElement.style.zoom` = 0.75, 1, 1.25 (đặt trước khi dựng canvas): đo khoảng cách từ đầu
  path của edge tới tâm handle trên màn hình; kéo nối bằng chuột thật. Đạt khi lệch ≤ 2 px và nối đúng điểm.
- [ ] Nếu lệch: thử zoom ngược rồi đo lại đủ 3 mức. Vẫn lệch: **dừng, báo chủ dự án** (spec mục 8).
- [ ] Xóa hai file tạm; `git status` không còn file nào của task này.
- [ ] Ghi kết quả; xem luôn Free mindmap ở 125% và báo chủ dự án nếu cũng lệch (không sửa).

## Task 2: Kiểu dữ liệu và kiểm dữ liệu

**File:** tạo `domain/diagram.ts`, `domain/diagram.test.ts`.

**Tạo ra:**

```ts
export const SHAPE_KINDS = ['square', 'rectangle', 'triangle', 'diamond', 'circle', 'ellipse'] as const;
export const POINTS = ['top', 'right', 'bottom', 'left'] as const;
export const ENDS = ['none', 'end', 'start', 'both'] as const;
export const DIAGRAM_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const;
export interface Shape { id: string; kind: ShapeKind; x: number; y: number; w: number; h: number; stroke: DiagramColor | null; fill: DiagramColor | null; text: string }
export interface Anchor { shape: string; point: Point }
export interface Link { id: string; from: Anchor; to: Anchor; ends: Ends; color: DiagramColor | null; label: string }
export interface Line { id: string; x1: number; y1: number; x2: number; y2: number; ends: Ends; color: DiagramColor | null }
export interface Diagram { height: number; shapes: Shape[]; links: Link[]; lines: Line[] }
export const LIMITS = { shapes: 100, lines: 100, links: 200, text: 200, minSide: 24, maxSide: 2000, coord: 10_000, minHeight: 200, maxHeight: 1200, height: 360 } as const;
export const emptyDiagram: () => Diagram;
export const parseDiagram: (value: unknown) => Diagram | null;
export const anchorPoint: (shape: Shape, point: Point) => { x: number; y: number };
```

- [ ] Viết test (chạy, thấy FAIL):
  - `nhận biểu đồ trống và biểu đồ đủ ba loại đối tượng`
  - `từ chối trường lạ, loại hình lạ, màu là chuỗi CSS, số không hữu hạn, NUL trong chữ` (mỗi trường hợp → `null`)
  - `từ chối mã trùng (kể cả giữa hình và đường), đường nối tới hình không có, nối hình với chính nó`
  - `từ chối quá trần số lượng, chữ, cỡ, tọa độ, chiều cao`
  - `điểm nối nằm trên đường viền`: hình `x 0, y 0, w 100, h 80`: chữ nhật `right` = `{100, 40}`; tam giác
    `right` = `{75, 40}`, `left` = `{25, 40}`, `top` = `{50, 0}`, `bottom` = `{50, 80}`
- [ ] Cài đặt; mã đối tượng khớp `/^[\w-]{1,40}$/`. Chạy test: PASS.

## Task 3: Thao tác trên biểu đồ

**File:** tạo `domain/diagramOps.ts`, `domain/diagramOps.test.ts`.

**Tạo ra** (đều trả bản mới, không sửa đầu vào; `null` = không làm được; tọa độ làm tròn và kẹp trong trần):

```ts
addShape(d, kind, center: XY): { diagram: Diagram; id: string } | null
moveShape(d, id, x, y): Diagram
resizeShape(d, id, point: Point, to: XY): Diagram
setShapeKind(d, id, kind): Diagram
patchShape(d, id, patch: Partial<Pick<Shape, 'stroke' | 'fill' | 'text'>>): Diagram
addLink(d, from: Anchor, to: Anchor): { diagram: Diagram; id: string } | null
patchLink(d, id, patch: Partial<Pick<Link, 'ends' | 'color' | 'label'>>): Diagram
addLine(d, a: XY, b: XY): { diagram: Diagram; id: string } | null
patchLine(d, id, patch: Partial<Omit<Line, 'id'>>): Diagram
moveLine(d, id, dx, dy): Diagram
removeObject(d, id): Diagram
duplicateObject(d, id): { diagram: Diagram; id: string } | null
setHeight(d, height): Diagram
```

- [ ] Test: cỡ mặc định (vuông, tròn 100×100; chữ nhật, oval 160×90; tam giác 120×100; thoi 140×100), tâm đúng
  `center`; `resizeShape` kéo `right` giữ cạnh trái, kéo `left` giữ cạnh phải, kẹp 24; vuông, tròn giữ đều cạnh và
  giữ tâm theo trục kia; đổi sang vuông, tròn lấy cạnh ngắn hơn, đường nối còn nguyên; `addLink` mặc định
  `ends: 'end'`, trả `null` khi nối chính nó hoặc hai điểm đã có đường (cả chiều ngược); `addLine` mặc định
  `ends: 'none'`, `null` khi ngắn hơn 10; xóa hình xóa đường nối của nó; nhân bản lệch +20, +20 (đường nối không nhân
  bản được → `null`); chạm trần → `null`; mọi kết quả qua được `parseDiagram`.
- [ ] Cài đặt; PASS.

## Task 4: Nội dung note nhận khối biểu đồ (web và máy chủ)

**File:** sửa `domain/content.ts`, `domain/content.test.ts`, `server/notes/routes.db.test.ts`.

**Dùng:** `parseDiagram`.

- [ ] Test `content.test.ts`: nhận `{ type: 'diagram', attrs: { data } }` ở cấp ngoài cùng; từ chối trong ô bảng,
  mục danh sách, trích dẫn; từ chối khi thiếu `data`, `data` sai, hoặc có `content`; **`cleanDoc` giữ nguyên `data`
  sai** để `parseDoc` vẫn từ chối (không biến thành khối rỗng).
- [ ] Test DB: `PUT /:id` lưu rồi đọc lại được biểu đồ; `data` sai → 400; 100 hình vẫn dưới 200 KB.
- [ ] Sửa `content.ts`: thêm `required` cho khối, `doc.children` = `[...BLOCKS, 'diagram']`, `cleanNode` trả nguyên
  khối `diagram`. Chạy `npx vitest run src/modules/notes/domain` và `npm run test:db`: PASS.
- [ ] Đo thời gian `parseDoc` + `JSON.stringify` cho note đầy trần trên Node, ghi vào spec mục 9.

## Task 5: Khối trong trình soạn

**File:** tạo `components/diagram/diagramNode.ts`, `diagramNode.test.ts`, `DiagramBlock.tsx`; sửa
`components/extensions.ts`, `extensions.test.ts`, `EditorToolbar.tsx`, `lines.ts`, `lines.test.ts`,
`LineNumbers.tsx`, `views/NoteEditor.test.tsx`, `shared/ui/icons.tsx`.

**Tạo ra:** khối `diagram` (atom, nhóm `diagram`, thuộc tính `data`); node gốc `doc` nội dung `(block | diagram)+`
thay `Document` của StarterKit (`document: false`; không thêm gói mới); lệnh `editor.commands.insertDiagram()`.
`DiagramBlock` nhận `NodeViewProps`, ghi bằng
`commit(next: Diagram)` = `closeHistory(tr.setNodeMarkup(getPos(), undefined, { data: next }))`.

- [ ] Test: `insertDiagram` chèn khối trống, khi con trỏ ở trong bảng hoặc danh sách thì chèn **sau** khối ngoài
  cùng đó; `getHTML` rồi nạp lại giữ đúng `data`; HTML có `data-diagram` sai thì không tạo khối; hai lần `commit`,
  một lần hoàn tác chỉ lui một bước; `lineStarts` tính khối biểu đồ là một dòng; nút **Chèn biểu đồ** có trên thanh
  công cụ; bấm chữ "Biểu đồ" ở đầu khung thì chọn cả khối (để chép, cắt); note có biểu đồ mở ra thấy khung tên
  "Biểu đồ".
- [ ] Cài đặt: `ReactNodeViewRenderer(DiagramBlock, { stopEvent: () => true, ignoreMutation: () => true })`; số dòng
  của khối đặt ngang đầu khung. PASS.

## Task 6: Vùng vẽ, hình, xem và sửa

**File:** tạo `DiagramCanvas.tsx` + test, `ShapeNode.tsx` + test; sửa `DiagramBlock.tsx` + test.

**Tạo ra:**

```ts
interface DiagramCanvasProps {
  data: Diagram;
  editing: boolean;
  tool: 'select' | 'line';
  selected: string | null;
  resizing: boolean;
  onChange: (next: Diagram) => void;   // một bước hoàn tác
  onSelect: (id: string | null) => void;
  onResizing: (on: boolean) => void;
  onToolDone: () => void;
}
```

`DiagramBlock` tải canvas bằng `lazy()`. Test giả `@xyflow/react` và giữ `props`, theo cách của
`shared/mindmap/MindmapCanvas.test.tsx`.

- [ ] Test: chế độ xem: `nodesDraggable`, `nodesConnectable`, `panOnDrag` tắt, `zoomOnScroll` tắt,
  `preventScrolling` tắt; bấm khung thì vào sửa; bấm nút hình thêm đúng loại ở giữa phần đang thấy; kéo xong
  (`onNodeDragStop`) gọi `onChange` một lần với vị trí mới; `snapGrid` 10; kéo mép dưới đổi `height` trong
  200–1200; 6 hình vẽ đúng loại và màu; đủ 100 hình thì 6 nút bị khóa, tooltip "Đã đủ 100 hình"; `selected` không
  còn trong `data` thì không hiện bảng nổi, không lỗi; **Xóa biểu đồ** xóa cả khối.
- [ ] Cài đặt (áp quyết định Task 1; `fitView` với `maxZoom: 1` khi xem; nút "vừa khung" khi sửa). PASS.
- [ ] `npm run build`: canvas nằm ở chunk riêng, chunk `NotesModule` tăng không đáng kể.

## Task 7: Đường nối

**File:** tạo `LinkEdge.tsx` + test, `ObjectActions.tsx` + test; sửa `DiagramCanvas.tsx`, `ShapeNode.tsx`.

**Dùng:** `addLink`, `patchLink`, `removeObject`, `anchorPoint`. Mỗi hình có 4 `Handle` mã `top|right|bottom|left`
đặt đúng theo `anchorPoint`.

- [ ] Test: `onConnect` tạo đường `ends: 'end'` và chọn nó (bảng hiện ngay); `isValidConnection` chặn nối chính nó;
  bảng có 4 nút kiểu (**Đường thẳng**, **Mũi tên phải**, **Mũi tên trái**, **Hai đầu**), `aria-pressed` đúng; `ends`
  quyết định `markerStart`/`markerEnd`; chọn màu đổi nét và đầu nhọn; **Xóa** bỏ đường; bấm đúp sửa nhãn
  (`Enter` hoặc rời ô thì ghi, `Esc` thì bỏ).
- [ ] Cài đặt: đoạn thẳng (`getStraightPath`), bảng bằng `EdgeToolbar`, màu bằng `ColorSwatches` trong
  `@radix-ui/react-popover`. PASS.

## Task 8: Thao tác trên hình

**File:** sửa `ObjectActions.tsx`, `ShapeNode.tsx`, `DiagramCanvas.tsx` và test.

**Dùng:** `setShapeKind`, `patchShape`, `resizeShape`, `duplicateObject`, `removeObject`.

- [ ] Test: bảng của hình có **Đổi hình** (6 lựa chọn), **Màu viền**, **Màu nền**, **Resize**, **Nhân bản**,
  **Xóa** và mỗi nút gọi đúng phép; bật Resize thì 4 `Handle` thay bằng 4 điểm kéo (tên "Kéo cạnh trên/phải/dưới/
  trái"), kéo thả gọi `onChange` **một** lần; bấm ra ngoài hình tắt Resize; bấm đúp hình gõ chữ, tối đa 200 ký tự.
- [ ] Cài đặt: bảng bằng `NodeToolbar`; điểm kéo dùng pointer capture, `screenToFlowPosition`, xem trước tại chỗ,
  ghi khi thả; điểm kéo mang lớp `nodrag nopan`. PASS.

## Task 9: Đường thẳng rời

**File:** tạo `LineNode.tsx` + test; sửa `DiagramCanvas.tsx`, `DiagramBlock.tsx`, `ObjectActions.tsx` và test.

**Dùng:** `addLine`, `patchLine`, `moveLine`, `removeObject`.

- [ ] Test: `tool: 'line'` thì kéo trên nền tạo đường đúng hai đầu rồi gọi `onToolDone`, không trượt nền; kéo ngắn
  hơn 10 không tạo; kéo đầu đổi đúng đầu đó; kéo thân dời cả hai đầu; bảng có **Kiểu**, **Màu**, **Xóa**.
- [ ] Cài đặt: node bao khung hai đầu; chỉ nét (kèm vùng bấm trong suốt 12 px) nhận chuột, phần còn lại của khung
  không che hình phía dưới. PASS.

## Task 10: Phím, hoàn tác, thoát, toàn màn hình

**File:** sửa `DiagramBlock.tsx` + test, `views/NoteEditor.test.tsx`.

- [ ] Test:
  - `Delete`, `Backspace` xóa đối tượng đang chọn; không chọn gì thì không xóa khối, không đụng chữ; trong ô gõ chữ
    thì thuộc ô chữ.
  - `Ctrl+Z`, `Ctrl+Y`, `Ctrl+Shift+Z` gọi hoàn tác, làm lại của trình soạn; `Ctrl+D` nhân bản, chặn mặc định.
  - `Esc` lui từng nấc: đang gõ → Resize → công cụ đường → bỏ chọn → thoát toàn màn hình biểu đồ → thoát sửa; luôn
    `preventDefault`, note đang toàn màn hình **vẫn** toàn màn hình.
  - Bấm ra ngoài thoát sửa; bấm trong bảng màu (portal) thì không.
  - `Ctrl+S` khi đang sửa biểu đồ vẫn lưu note.
  - Nút toàn màn hình của khung bật tắt `data-fullscreen`.
- [ ] Cài đặt. PASS.

## Task 11: Kiểm trên trình duyệt, tài liệu, chạy toàn bộ

**File:** `brd/BRD_myPM.md` (NOTE-09 trở đi), `TRACEABILITY.md`, `CHANGE_LOGS.md`, `docs/COMPONENTS.md` (chỉ khi có
đổi component dùng chung), spec (ghi kết quả zoom, số đo CPU), `version.json`.

- [ ] Trình duyệt với database `_test`: làm đủ spec mục 4, 5 bằng chuột thật; 4 theme; zoom 75%, 100%, 125%; toàn
  màn hình note và biểu đồ; lưu, tải lại trang thấy nguyên; chép dán khối; console không lỗi. Dừng server, trả
  `.claude/launch.json` như cũ.
- [ ] Cập nhật tài liệu; `npm run version:stamp`.
- [ ] `npx tsc -b`, `npm test`, `npm run test:db`, `npm run build`: đều đạt.
- [ ] Review độc lập bằng subagent nếu chủ dự án đồng ý; sửa lỗi Critical, Important theo TDD rồi chạy lại.
