# Thứ tự theo ngày, kéo thả đổi thứ tự, đặt lại — Kế hoạch thực hiện

> Thực thi trong phiên bằng `superpowers:executing-plans` (theo `AGENTS.md`). Chủ dự án duyệt thiết kế và yêu cầu
> làm ngày 2026-12-02.

**Mục tiêu:** làm đúng [thiết kế đợt B](../specs/2026-12-02-keo-tha-thu-tu-design.md) (REQ-20261202-01).

**Cách làm:** `domain/order.ts` thuần (sắp xếp, đặt chỗ, quyết định vị trí thả) → store giao diện giữ `order` →
`ProjectsModule` và Gantt dựng cây đã sắp (`orderTree`) nên mọi nơi đọc `childIds` thấy cùng thứ tự → tay nắm kéo,
phím và nút đặt lại ở ba view. Mỗi việc: viết test, chạy thấy fail, viết mã, chạy thấy pass.

**Công nghệ:** React, Zustand, Tailwind, Lucide, Vitest, React Testing Library. Không thêm thư viện; không đổi
database, API.

## Ràng buộc chung

- Khóa `order`: mã cha, chuỗi rỗng cho Space. Mỗi danh sách tối đa 1.000 mã, tối đa 10.000 khóa.
- Mặc định: ngày bắt đầu (đã tính cho mục cha) tăng dần, hòa thì giữ thứ tự gốc của `childIds`.
- Cha đã có danh sách: các mã còn là con theo danh sách, mục còn lại xếp theo ngày vào cuối.
- Không đổi `version` của store `mypm-projects-ui`. Chữ giao diện tiếng Việt. Không nghiệm thu điện thoại.
- Commit, push chỉ khi chủ dự án yêu cầu.

## Điểm cần soi khi review

- Cha có hai con trùng ngày bắt đầu: thứ tự ổn định, không nhảy giữa các lần dựng.
- Đổi ngày lúc kéo thanh Gantt: dòng không nhảy; thả xong mới xếp lại.
- Đang lọc, thả vào chỗ sau mục cuối đang thấy: mục không bị đẩy qua mục đang bị ẩn.
- Danh sách đã lưu chứa mã lạ, trùng, của cha khác, hoặc dài quá giới hạn.
- Esc, thả ngoài vùng hợp lệ, hoặc hủy con trỏ khi đang kéo: không đổi thứ tự.

## Task 1: Logic thứ tự (`domain/order.ts`)

**File:** tạo `src/modules/projects/domain/order.ts`, `order.test.ts`; sửa `domain/outline.ts` (`rowGroup`),
`outline.test.ts`.

**Interfaces:**

- `ROOT_KEY = ''`; `type ChildOrder = Record<string, string[]>`.
- `orderTree(tree: Tree, order: ChildOrder): Tree` — bản sao, `childIds` và `rootIds` đã sắp.
- `snapshotOrder(tree: Tree): ChildOrder` — thứ tự đầy đủ đang có của mọi cha (kể cả `ROOT_KEY`).
- `placeAmong(full: readonly string[], visible: readonly string[], id: string, beforeId: string | null): string[]`.
- `stepAmong(full, visible, id, delta: -1 | 1): string[]` — trả đúng `full` khi không dời được.
- `dropSlot(centers: readonly { id: string; y: number }[], pointerY: number): string | null` — mã đứng ngay sau chỗ
  thả (`null`: cuối), `centers` là các mục cùng cha trừ mục đang kéo, theo thứ tự.
- `rowGroup(rows: readonly { id: string; depth: number }[], id: string): { from: number; to: number } | null`.

- [ ] Test: `orderTree` xếp theo ngày ở mọi cấp, hòa giữ thứ tự gốc, mục cha theo ngày đã tính; có danh sách thì theo
  danh sách, mục mới ở cuối theo ngày, mã lạ và trùng bị bỏ; cây gốc không bị đổi.
- [ ] Test: `placeAmong` đặt trước một mục, cuối (sau mục đang thấy cuối cùng, không qua mục ẩn); `stepAmong` bỏ qua
  mục ẩn, đầu và cuối trả đúng `full`; `dropSlot`; `rowGroup` gồm mọi cấp dưới đang hiện.

## Task 2: Store giao diện

**File:** `store/ui.ts`; test `store/ui.test.tsx`.

**Interfaces:** `order: ChildOrder`, `setOrder(parentKey: string, ids: string[]): void`,
`resetOrder(parentKeys: readonly string[]): void`; `order` nằm trong `partialize` và `restore`.

- [ ] Test: lưu và nạp lại `order`; bỏ khóa sai dạng, danh sách có mã sai, danh sách quá 1.000 mã; thiếu `order` thì
  rỗng; `resetOrder` chỉ xóa các khóa được nêu.

## Task 3: Dựng cây đã sắp ở mọi nơi

**File:** `ProjectsModule.tsx`, `views/GanttView.tsx`. Test: `ProjectsModule.test.tsx` (mới), `GanttView.test.tsx`.

- [ ] Test: Danh sách, thanh bên và "Mục con" cùng thứ tự theo ngày (dữ liệu có mục bắt đầu muộn đứng trước theo thứ
  tự tạo); Gantt đúng thứ tự đó; đã lưu `order` thì cả bốn nơi theo `order`.
- [ ] Gantt: cây xem trước khi kéo thanh dùng thứ tự đã chốt của cây đang lưu (`snapshotOrder`), test thanh đang kéo
  qua ngày của mục khác mà dòng không đổi chỗ.

## Task 4: Tay nắm kéo, phím, Danh sách

**File:** tạo `components/ReorderHandle.tsx`, `views/useReorder.ts`; sửa `views/ListView.tsx`. Test:
`components/ReorderHandle.test.tsx`, `views/ListReorder.test.tsx`.

**Interfaces:**

- `ReorderHandle({ label: string; onMove(delta: -1 | 1): void; onDragStart(event): void; className?: string })`.
- `useReorder(tree: Tree, rows: { node: Computed }[])` trả `{ drag: { id; beforeId } | null; siblingsOf(id): string[];
  move(id, delta): void; drop(id, beforeId): void; handleProps(id) }`; `move` báo bằng `useNotice`.

- [ ] Test: nút có `aria-label`; mũi tên lên, xuống gọi `onMove(-1)`, `onMove(1)`; phím khác bỏ qua; focus ở lại nút
  sau khi dời.
- [ ] Test Danh sách: mũi tên dời mục cùng cha (mục cha mang theo cấp dưới), TT đổi theo, `order` được lưu; dời ở
  đầu, cuối không đổi gì; kéo bằng pointer (giả `getBoundingClientRect`) thả giữa hai dòng; Esc, thả ngoài thì
  không đổi; chỉ một mục cùng cha đang hiện thì không có tay nắm; đang lọc thả cuối không qua mục ẩn.
- [ ] Viết mã: tay nắm `GripVertical` ở góc trái ô TT, hiện khi trỏ hoặc focus; dòng đang kéo mờ, vạch thả bằng
  bóng trong của các ô.

## Task 5: Gantt

**File:** `views/GanttView.tsx`. Test: `views/GanttReorder.test.tsx`.

- [ ] Test: tay nắm ở cột Tên, mũi tên dời, kéo pointer thả; kéo thanh theo chiều ngang vẫn đổi ngày, không đổi thứ
  tự; sau khi thả, thứ tự theo `order`.
- [ ] Viết mã: dùng lại `ReorderHandle`, `useReorder`; vạch thả là phần tử tuyệt đối trong dòng.

## Task 6: Mindmap

**File:** `views/MindmapView.tsx`. Test: `domain/order.test.ts` (đã có `dropSlot`), `views/MindmapView.test.tsx`.

- [ ] Test: thả node không trúng cha nào, còn trong cột của mình thì gọi đặt thứ tự theo `dropSlot` trên các node cùng
  cha; thả lệch cột thì không đổi; thả trúng cha hợp lệ vẫn chuyển cha, không đổi thứ tự.
- [ ] Viết mã; câu gợi ý nói thêm cách đổi thứ tự. Kéo thật kiểm trên trình duyệt.

## Task 7: Nút Đặt lại thứ tự

**File:** tạo `components/ResetOrderButton.tsx`; sửa ba view. Test: `components/ResetOrderButton.test.tsx`.

**Interfaces:** `ResetOrderButton({ tree: Tree; scopeId: string | null })`.

- [ ] Test: vô hiệu khi phạm vi chưa có thứ tự tự xếp; bấm thì hỏi, nêu đúng số mục cha; Hủy giữ nguyên; đồng ý chỉ
  xóa khóa trong phạm vi (chọn Space thì không xóa khóa của các Space khác, chọn MyPM thì xóa cả `ROOT_KEY`); cả
  ba view có nút.
- [ ] Viết mã: `Button` outline cỡ nhỏ, icon `ListRestart`, `Dialog` xác nhận; đặt cạnh "Mở đến".

## Task 8: Tài liệu, kiểm chứng

- [ ] BRD (3.4, 3.7, mục mới ORD), UI-DESIGN (mục 4, 5.0, 8), TRACEABILITY, CHANGE_LOGS.
- [ ] `npm run version:stamp`; `npm test`; `npm run build`.
- [ ] Database test local, cổng riêng: kéo thật ở ba view, tải lại còn nguyên, đổi ngày thì xếp lại, đặt lại; sáng
  và tối; console không lỗi.
