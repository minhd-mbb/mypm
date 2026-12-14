# Free mindmap và tạo node tức thì — kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (hoặc superpowers:subagent-driven-development nếu chủ dự án đồng ý dùng subagent). Đánh dấu `- [ ]` khi xong từng bước.

**Goal:** Node trên Mindmap hiện ngay và tự lưu sau 15 giây; thêm module Free mindmap với nhiều bản vẽ riêng của mỗi người.

**Architecture:** Tách khung vẽ của `MindmapView` thành `src/shared/mindmap/` dùng cho cả hai nơi. Mindmap công việc đưa việc tạo node vào hàng đợi ghi sẵn có (loại thay đổi `create`). Free mindmap là module mới, mỗi bản vẽ một bản ghi `jsonb` có `version`.

**Tech Stack:** React, TypeScript strict, Zustand, `@xyflow/react`, Hono, Drizzle, zod, Vitest. Không thêm thư viện.

**Spec:** [2026-12-14-free-mindmap-design.md](../specs/2026-12-14-free-mindmap-design.md)

## Global Constraints

- Làm thẳng trên `main`; **không commit, push khi chủ dự án chưa yêu cầu**. Cuối mỗi phần dừng lại báo cáo.
- TDD: viết test, chạy thấy đỏ, mới viết mã.
- Lưu Mindmap: chờ 15.000 ms không có thay đổi mới, chậm nhất 60.000 ms. View khác giữ 5.000 / 30.000 ms.
- Free mindmap: 500 node mỗi bản vẽ, ghi chú 500 ký tự, tên 200 ký tự, 100 bản vẽ mỗi người, thân request 600.000 byte.
- Bản vẽ chỉ chủ nhân đọc, ghi được, kể cả Superadmin cũng không thấy của người khác.
- `server/` chỉ import từ `src/` phần `domain/`; `shared/` không import module; module dùng module khác qua `index.ts`.
- Icon chỉ Phosphor qua `src/shared/ui/icons.tsx`; nút theo UI-DESIGN mục 5; thông báo dùng `floatMessage`, `timeout: 5`.
- Component mới được duyệt: hàng chấm tròn chọn màu. Cần thêm component khác thì hỏi trước.
- Agent không chạy lệnh ghi lên Supabase; test database chỉ trên database `_test`.

## Review Focus

1. Đang gõ tên node mới thì phản hồi lưu về (kèm `uid`, `no`): ô nhập giữ nguyên chữ và focus. (Task 4)
2. Nhấn Enter khi bộ gõ tiếng Việt đang ghép chữ (`isComposing`): không đóng ô. (Task 4)
3. Mất mạng khi có node mới rồi quay lại tab (dữ liệu tải lại): node chưa lưu vẫn trên màn hình. (Task 2, 4)
4. Kéo một mục có sẵn vào node chưa lưu rồi xóa node đó trước khi lưu: mục vẫn bị xóa trong database, gói không lỗi. (Task 2)
5. Đổi sang bản vẽ khác khi bản hiện tại chưa lưu được: nội dung chưa lưu không mất. (Task 7)

---

## Phần A — Khung vẽ dùng chung

### Task 1: Tách `MindmapCanvas`

**Files:**
- Create: `src/shared/mindmap/MindmapCanvas.tsx`, `src/shared/mindmap/MindmapCanvas.test.tsx`, `src/shared/lib/order.ts`
- Move: `views/mindmapMotion.ts`, `views/useMindmapMotion.ts` và hai file test của chúng → `src/shared/mindmap/`
- Modify: `src/modules/projects/views/MindmapView.tsx`, `components/MindCard.tsx`, `domain/order.ts` (chuyển `dropSlot`, `columnDrop`, `placeAmong`, `sameList` sang `shared/lib/order.ts` rồi export lại)

**Interfaces — Produces:**

```ts
export const ROOT_ID = '__root__';
export const NODE_W = 240, NODE_H = 64;
export interface MindState { id: string; open: boolean; childCount: number; selected: boolean; target: boolean }
export interface MindmapCanvasProps<T> {
  roots: string[];                              // một phần tử: là gốc; nhiều: dựng gốc ảo ROOT_ID
  childrenOf: (id: string) => string[];         // con đang được phép hiện
  isOpen: (id: string) => boolean;
  content: (id: string) => T;                   // gọi cả với ROOT_ID ảo
  contentKey: (id: string) => string;           // đổi thì dựng lại node
  card: ComponentType<{ state: MindState; content: T }>;
  selected: string | null;
  onNodeClick: (id: string) => void;
  focus: { id: string; seq: number } | null;    // seq đổi: đưa node vào giữa, zoom 1
  fitSeq: number;                               // đổi: fitView sau MOTION_MS + 50
  draggable: (id: string) => boolean;
  subtreeOf: (id: string) => string[];
  parentOf: (id: string) => string | null;
  allChildrenOf: (id: string) => string[];      // gồm cả con bị lọc ẩn
  canDrop: (id: string, targetId: string) => boolean;
  onDrop: (id: string, targetId: string) => void;
  canReorder: (id: string) => boolean;
  onReorder: (ids: string[]) => void;
  onLocate?: () => void;                        // không có thì nút Căn node bị khóa
  panelOpen: boolean;                           // đang mở bảng: Esc không thoát toàn màn hình
  toolbar?: ReactNode;                          // trước nút Căn node và Toàn màn hình
  aside?: ReactNode;                            // bên phải thanh công cụ
  hint?: string;
  area?: (flow: ReactNode) => ReactNode;        // mặc định bọc div flex-1
}
export function MindmapCanvas<T>(props: MindmapCanvasProps<T>): JSX.Element; // tự bọc ReactFlowProvider
```

`MindCard` thành `card` của view công việc: `ComponentType<{ state: MindState; content: MindContent }>`, với `MindContent` là các trường `item`, hàm xử lý, `context`, `highlight` hiện có. View giữ `selected`, `focus`, mở đóng nhánh; canvas giữ bố cục, chuyển động, kéo thả, toàn màn hình.

- [ ] Viết `MindmapCanvas.test.tsx`: dữ liệu giả `gốc → a, b; a → a1`, card hiện `id`. Test: `vẽ đủ node đang mở` (a đóng thì không có a1); `nhiều gốc thì có ROOT_ID`; `kéo trúng node canDrop thì gọi onDrop(id, target)`; `thả giữa các node cùng cha gọi onReorder đúng thứ tự` (dùng cách mock `ReactFlow` như `MindmapReorder.test.tsx`). Chạy `npx vitest run src/shared/mindmap` → đỏ.
- [ ] Chuyển file và viết `MindmapCanvas`, sửa `MindmapView` dùng nó. Không đổi hành vi.
- [ ] `npm test` xanh; test Mindmap cũ **không sửa kỳ vọng** (chỉ sửa đường dẫn import). `npm run build` không lỗi.
- [ ] Trên trình duyệt: mở `/projects/mindmap`, thử đóng mở, kéo, tìm, toàn màn hình.

**Điểm dừng:** báo cáo phần A.

---

## Phần B — Mindmap công việc: tạo trước, lưu sau

### Task 2: Hàng đợi nhận `create`

**Files:** Modify `domain/changes.ts`, `sync/queue.ts`, `sync/policy.ts`, `sync/api.ts`, `sync/apply.ts` (trong `src/modules/projects/`). Test `sync/queue.test.ts`, `sync/api.test.ts`, tạo `sync/apply.test.ts`.

**Interfaces — Produces:**

```ts
// domain/changes.ts
export type Change = ... | { op: 'create'; id: string; parentId: string; name: string; rank: number };
export interface Created { id: string; uid: number; no: number | null; rank: number }
export interface SaveResult { moved: Moved[]; created?: Created[] }
// sync/policy.ts
export const MINDMAP_IDLE_MS = 15000, MINDMAP_MAX_MS = 60000;
// sync/queue.ts
push(changes: Change[], options?: { slow?: boolean }): Promise<boolean>   // slow: dùng hằng MINDMAP_*, tên không gửi ngay
shouldPause?: (error: unknown, changes: Change[]) => 'auth' | 'offline' | false
// sync/api.ts
export class Unreachable extends Error {}   // fetch hỏng, hết giờ, mã >= 500
```

`applyToItems` với `create`: thêm mục `{ type: childTypeOf(cha.type), description: '', status: 'todo', rank, ... }`; cha không còn hoặc mã đã có thì bỏ qua.

- [ ] Viết test hàng đợi, tên và ý chính:
  - `slow: gửi sau 15 giây, tên không gửi ngay` (chưa gửi ở 14.999 ms, gửi ở 15.000 ms);
  - `slow: sửa liên tục vẫn gửi sau 60 giây`;
  - `có cả thay đổi thường thì gửi theo hạn sớm hơn` (5.000 ms, một gói gồm cả hai);
  - `create đứng trước move rồi mới tới patch, cha trước con`;
  - `xóa mục chưa gửi: bỏ create, patch, move của cả nhánh, không gửi delete`;
  - `mục có sẵn đã chuyển vào node bị xóa trước khi gửi thì gửi delete cho mục đó`;
  - `offline: giữ thay đổi, status 'error' với count > 0; push kế tiếp hoặc flush thì gửi lại`.
- [ ] Viết test `api`: mất mạng và mã 500 ném `Unreachable`; 409 vẫn `Rejected`; 400 là `Error` thường. Test `apply`: áp `create` rồi `patch` tên cho đúng mục.
- [ ] Chạy `npx vitest run src/modules/projects/sync` → đỏ, cài đặt, chạy lại → xanh.

`'auth'` giữ nguyên hành vi hiện tại (chờ `resume`). `'offline'` thì `push` và `flush` tự gỡ dừng. Sự kiện `online` gọi `queue.flush()` (đặt trong `store/lifecycle.ts`).

### Task 3: API nhận `create` trong `/api/changes`

**Files:** Modify `server/write/schema.ts`, `server/write/apply.ts`, `server/write/create.ts`. Test `server/write/schema.test.ts`, `server/write/apply.db.test.ts`.

**Interfaces:** Consumes `Change`, `Created` (Task 2). Produces `export async function createFromChange(tx: Transaction, actor: Actor, change: Extract<Change, { op: 'create' }>): Promise<Created>` trong `create.ts`, dùng lại `insert` (thêm tham số `rank`).

- [ ] Test `schema`: nhận `create` đúng dạng; từ chối tên trống, `parentId: null`, trường lạ, `rank` âm.
- [ ] Test database:
  - `tạo cha rồi con trong một gói, trả uid, no, rank`;
  - `create rồi patch tên trong cùng gói`;
  - `gửi lại create đã lưu thì không lỗi, không tạo trùng, tên theo bản sau`;
  - `người chỉ xem hoặc ngoài phạm vi: 409, không ghi gì của cả gói`;
  - `dưới Space (cần key) hoặc dưới Subtask: 409`;
  - `mã đã tồn tại dưới cha khác: 409`.
- [ ] `npm run test:db` đỏ → cài đặt → xanh. Với `create` đã tồn tại đúng cha: `authorizeCreate` rồi cập nhật `name`, `sort_order`.

### Task 4: Store và view

**Files:** Modify `store/data.ts`, `store/lifecycle.ts`, `views/MindmapView.tsx`, `components/MindCard.tsx`, `docs/DATA_WRITE_POLICY.md`. Test `views/MindmapView.test.tsx`, `store/sync.test.ts`, `src/test/api.ts`.

**Interfaces — Produces (trong `useData`):**

```ts
createQuick: (parentId: string) => string | null;   // mã node mới; null nếu không tạo được (đã báo lý do)
updateText: (id, patch, options?: { slow?: boolean }) => Promise<boolean>;
move: (id, newParentId, options?: { slow?: boolean }) => void;
reorder: (ids, options?: { slow?: boolean }) => void;
flushNow: () => void;
```

- [ ] Sửa và thêm test view:
  - `bấm + hiện node ngay, chưa gọi API, ô tên mở sẵn và chọn hết chữ`;
  - `bấm + hai lần tạo hai node` (thay test "chỉ tạo một");
  - `sau 15 giây gửi một gói gồm create và patch tên`;
  - `mở chi tiết thì lưu ngay`, `rời view thì lưu ngay`;
  - `API từ chối: node biến mất, float message kèm lý do` (thay test cũ);
  - `phản hồi lưu về khi đang gõ: ô giữ chữ và focus`;
  - `Enter khi isComposing không đóng ô`;
  - `đang lọc làm node mới bị ẩn thì báo` (giữ, nhưng không mở ô tên);
  - `node Space vẫn mở bảng thêm` (giữ).
- [ ] Test store: `tải lại khi có create đang chờ thì node vẫn còn`; `lưu lỗi mạng rồi có mạng lại thì gửi đúng gói`.
- [ ] Chạy đỏ → cài đặt → xanh.

Ghi chú cài đặt:
- `createQuick`: `quickChild` + `createProblem`, `commitPending()`, đặt `confirmed` như `commit`, `addItem`, `queue.push([...], { slow: true })`. `rank` là số lớn hơn mọi `rank` đang có. Không sửa `diffItems`.
- `onSaved` ghi `uid`, `no`, `lastChildNo` từ `created`.
- `shouldPause` trong `data.ts`: `Unauthorized` → `'auth'`; `Unreachable` và gói có `create` → `'offline'`; còn lại `false`.
- View giữ `editing: string | null`, đưa vào `contentKey`; `NodeTitle` mở sẵn khi trùng. Node React Flow bị ẩn cho tới khi đo xong nên focus trong `requestAnimationFrame` cho tới khi nhận được.
- Bỏ `busy`, `retryIds`, `waiting`. `flushNow` gọi khi mở chi tiết và khi view unmount.

- [ ] `npm test`, `npm run test:db`, `npm run build`. Trình duyệt: bấm + liên tiếp, gõ tên, đợi 15 giây, tải lại trang thấy còn.
- [ ] `npm run version:stamp`; CHANGE_LOGS, TRACEABILITY (`REQ-20261214-02`), BRD dòng Mindmap.

**Điểm dừng:** báo cáo phần B; phát hành riêng được, không cần migration. Hỏi commit.

---

## Phần C — Free mindmap

### Task 5: Quy tắc bản vẽ

**Files:** Create `src/modules/mindmaps/domain/doc.ts`, `doc.test.ts`; `src/shared/lib/id.ts` (chuyển `newId` sang đây, `projects/store/newId.ts` export lại).

**Interfaces — Produces:**

```ts
export const MIND_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const;
export type MindColor = (typeof MIND_COLORS)[number];
export interface MindNode { id: string; parentId: string | null; name: string; note?: string; color?: MindColor }
export const MAX_NODES = 500, MAX_NAME = 200, MAX_NOTE = 500, MAX_MAPS = 100, MAX_MAP_BYTES = 600_000;
export const NEW_NODE_NAME = 'Ý mới';
export function parseNodes(value: unknown): MindNode[] | null;
export function childrenOf(nodes: MindNode[], parentId: string | null): string[];
export function subtreeOf(nodes: MindNode[], id: string): string[];
export function addChild(nodes: MindNode[], parentId: string | null, id: string): MindNode[] | null; // null: đủ 500
export function patchNode(nodes: MindNode[], id: string, patch: { name?: string; note?: string; color?: MindColor | null }): MindNode[];
export function removeBranch(nodes: MindNode[], id: string): MindNode[];
export function moveNode(nodes: MindNode[], id: string, parentId: string | null): MindNode[] | null;  // null: vòng
export function reorderNodes(nodes: MindNode[], ids: string[]): MindNode[];
```

- [ ] Test: `parseNodes` từ chối mã trùng, cha không có, vòng, màu lạ, trường lạ, tên trống, NUL, 501 node, ghi chú 501 ký tự; `addChild` ở node thứ 501 trả `null`; `moveNode` vào chính nhánh mình trả `null`; `removeBranch` xóa cả cháu; `reorderNodes` chỉ đổi chỗ các mục trong `ids`; `patchNode` với `color: null` và `note: ''` bỏ trường.
- [ ] Đỏ → cài đặt → `npx vitest run src/modules/mindmaps` xanh.

### Task 6: Bảng và API

**Files:** Modify `server/db/schema.ts`, `server/app.ts`; Create `server/migrations/0018_mindmaps.sql` và `.down.sql` (sinh bằng `npm run db:generate -- --name mindmaps`, thêm khối `REVOKE` như `0015`), `server/mindmaps/routes.ts`, `store.ts`, `routes.db.test.ts`.

**Interfaces — Produces:**

| Gọi | Thân | Trả |
|---|---|---|
| `GET /api/mindmaps` | | `{ maps: { id, name, updatedAt }[] }` mới sửa trước |
| `GET /api/mindmaps/:id` | | `{ map: { id, name, nodes, version } }`; không thấy: 404 |
| `POST /api/mindmaps` | `{ id, name }` | 201 `{ map }`; mã đã có của mình: 200; quá 100: 409 |
| `PUT /api/mindmaps/:id` | `{ version, name, nodes }` | `{ version }`; cũ: 409; không thấy: 404 |
| `DELETE /api/mindmaps/:id` | | 204 |

Cột: `id text pk`, `user_id uuid` (FK `auth_app.users`, cascade), `name text`, `nodes jsonb default '[]'`, `version integer default 1`, `created_at`, `updated_at`; index `(user_id, updated_at)`.

`PUT` cập nhật có điều kiện `version`; không trúng dòng nào thì: `name` và `nodes = $::jsonb` trùng → trả version hiện tại; còn lại 409.

- [ ] Test database: tạo, đọc, ghi, xóa; **người khác và Superadmin khác nhận 404 ở đọc, ghi, xóa, và không thấy trong danh sách**; chưa đăng nhập 401; sai nguồn 403; `version` cũ 409; gửi lại cùng nội dung 200; nodes sai dạng 400; thân quá lớn 413; bản vẽ thứ 101 bị từ chối; xóa user xóa theo bản vẽ.
- [ ] Đỏ → cài đặt → `npm run db:migrate` (local) → `npm run test:db` xanh; thử `db:rollback` rồi migrate lại.

### Task 7: Tự lưu và store

**Files:** Create `src/shared/lib/autosave.ts`, `autosave.test.ts`; `src/modules/mindmaps/sync/api.ts`, `store/maps.ts`, `store/maps.test.ts`. Modify `src/test/api.ts` (giả `/api/mindmaps`).

**Interfaces — Produces:**

```ts
export type SaveState = 'saved' | 'pending' | 'saving' | 'error' | 'conflict';
export function createAutosave(options: {
  idleMs: number; maxMs: number;
  save: (keepalive: boolean) => Promise<void>;
  isConflict: (error: unknown) => boolean;
}): { touch(): void; flush(keepalive?: boolean): Promise<boolean>; stop(): void;
      status(): { state: SaveState; dueAt: number | null }; subscribe(listener: () => void): () => void };

// store/maps.ts
export const useMaps: { list; listState: 'loading' | 'ready' | 'error'; docs: Record<string, { name: string; nodes: MindNode[]; version: number }>;
  loadList(); open(id); create(name): Promise<string | null>; remove(id): Promise<boolean>;
  edit(id: string, change: (doc) => doc): void;   // đổi màn hình, gọi touch()
  reload(id): Promise<void>; flushAll(keepalive?: boolean): Promise<boolean> };
```

Mỗi bản vẽ một autosave riêng; `open` không tải đè bản còn thay đổi chưa lưu. `keepalive` chỉ bật khi thân ≤ 60.000 byte.

- [ ] Test autosave (fake timers): gửi ở 15.000 ms; sửa liên tục gửi ở 60.000 ms; sửa trong lúc đang gửi thì gửi tiếp lượt sau; lỗi thường giữ bẩn và thử lại ở `touch`/`flush`; conflict thì dừng.
- [ ] Test store: `đổi bản vẽ khi lưu lỗi rồi quay lại: nội dung còn nguyên`; `lượt lưu sau dùng version mới`; `conflict rồi reload lấy bản server`; `đăng xuất: flush trước, người khác đăng nhập thì xóa sạch docs`; xóa bản vẽ đang chờ lưu thì không gửi `PUT`.
- [ ] Đỏ → cài đặt → xanh. Đăng ký `registerLogoutGuard`, `beforeunload`, `visibilitychange`, `pagehide`, `online` trong `store/maps.ts`.

### Task 8: Module và khung vẽ

**Files:** Create `src/modules/mindmaps/{index.ts, MindmapsModule.tsx, MindmapsModule.test.tsx, sync/SaveStatus.tsx, components/MapList.tsx, components/NodeCard.tsx, views/MapView.tsx}`. Modify `src/app/modules.ts`, `src/app/App.tsx`, `src/shared/ui/icons.tsx`, `docs/COMPONENTS.md`.

**Interfaces:** Consumes `MindmapCanvas` (Task 1), `useMaps` (Task 7). Produces `mindmapsModule: ModuleDefinition` (`id: 'mindmaps'`, `label: 'Free mindmap'`, icon `TreeStructure`), `MindmapsStatus`.

- [ ] Test:
  - `thanh bên có Free mindmap ngay dưới Dự án`;
  - `chưa có bản vẽ: trạng thái trống và nút tạo`; tạo xong chuyển tới `/mindmaps/<id>`;
  - `đổi tên ở cột danh sách đổi chữ node gốc và ngược lại`;
  - `xóa bản vẽ phải xác nhận` (Dialog);
  - `+ thêm node "Ý mới", ô tên mở sẵn`; `node thứ 501 báo đã đủ`;
  - `kéo đổi cha, đổi thứ tự`; node gốc không kéo được;
  - `mã bản vẽ lạ hiện trang không tìm thấy`.
- [ ] Đỏ → cài đặt → xanh.

`/mindmaps` chuyển tới bản vẽ mới sửa nhất. Mở đến: `1`, `2`, `3`, `Tất cả`. Mở đóng nhớ trong `localStorage` khóa `mypm-mindmaps-open` (dữ liệu không tin cậy, lọc khi đọc). Mặc định mở hết. Tìm node: ô riêng trong module, không phân biệt hoa thường và dấu, tối đa 10 kết quả; tách phần hiện ô và danh sách của `NodeSearch` sang `src/shared/mindmap/SearchBox.tsx` để cả hai dùng. Trạng thái lưu: `App.tsx` hiện `MindmapsStatus` khi ở `/mindmaps`, còn lại `ProjectsStatus`.

### Task 9: Bảng node, màu, hoàn tác

**Files:** Create `src/shared/ui/ColorSwatches.tsx`, `.test.tsx`; `src/modules/mindmaps/components/NodePanel.tsx`. Modify `views/MapView.tsx`, token màu trong `src/shared/styles/`, `docs/COMPONENTS.md`.

**Interfaces — Produces:** `ColorSwatches({ label, value, options, onChange }: { label: string; value: string | null; options: readonly { id: string; label: string; className: string }[]; onChange: (id: string | null) => void })` — nhóm radio, chấm đầu là "Không màu", nhãn đọc được, dùng được bằng phím, cảm ứng tối thiểu 44px.

- [ ] Test `ColorSwatches`: chọn màu, bỏ màu, `aria-checked`, phím mũi tên.
- [ ] Test view: nút bút mở bảng; sửa tên, ghi chú, màu áp dụng ngay và không có nút Save; tên để trống khi rời ô thì giữ tên cũ; card hiện icon khi có ghi chú và viền theo màu; `Xóa` xóa cả nhánh, Toast **Hoàn tác** trả lại đúng thứ tự.
- [ ] Đỏ → cài đặt → xanh. Sáu màu dùng token theo theme, kiểm ở mọi theme.

### Task 10: Kiểm chứng và tài liệu

- [ ] `npm test`, `npm run test:db`, `npm run build`.
- [ ] Đo CPU: bản vẽ 500 node, ghi chú 500 ký tự mỗi node, gọi `PUT` qua `npm run dev:worker` 20 lần. Ước lượng trên 10 ms thì giảm giới hạn và báo chủ dự án; ghi kết quả vào spec mục 6.
- [ ] Trình duyệt: máy tính và điện thoại, hai theme; hai tab cùng bản vẽ thấy thông báo conflict.
- [ ] BRD (mục mới Free mindmap, bảng URL), TRACEABILITY (`REQ-20261214-03`), DATA_WRITE_POLICY, COMPONENTS, CHANGE_LOGS, `npm run version:stamp`.
- [ ] Đề xuất review độc lập bằng subagent (đụng dữ liệu và quyền riêng tư), chỉ chạy khi chủ dự án đồng ý.
- [ ] Đánh giá giới hạn Cloudflare theo CLOUD_FLARE.md mục 6 trong báo cáo.

**Điểm dừng:** nhắc chủ dự án chạy `db:migrate` trên Supabase **trước** khi push; hỏi commit.
