# Kế hoạch: thêm và xóa object

**Mục tiêu:** REQ-20261128-33, -34.
**Spec:** [thiết kế](../specs/2026-11-28-them-xoa-object-design.md) (đã duyệt).
**Cách làm:** TDD, trong phiên, không subagent, không commit khi chưa được yêu cầu.

## Ràng buộc

- Không thêm thư viện. Không ghi gì lên Supabase.
- Xóa Subtask hoãn 10 giây; Task trở lên xác nhận rồi xóa ngay. Không xóa được Space cuối cùng.
- ID, số, key đã cấp không dùng lại. Tạo mới chỉ hiện trên màn hình sau khi database nhận.

## Điểm dễ sót (phải có test)

1. Đang chờ xóa mà có thay đổi khác, ẩn trang, tải lại dữ liệu.
2. Hoàn tác trả đúng thứ tự mục cùng cấp.
3. Số của con đã xóa không cấp lại khi cha chưa có `last_child_no`.
4. Xóa phạm vi đang xem thì lên cấp trên.
5. Xóa hai lần (hai tab) không lỗi.

## Task 1 — Quy tắc

`domain/changes.ts`: `Change` thêm `{ op: 'delete'; id }`; `NewItem`.
`domain/remove.ts`: `childTypeOf(type)`, `removeSubtree(items, id)`, `addItem(items, item)`,
`isLastSpace(items, id)`.
`sync/diff.ts`, `sync/apply.ts`: hiểu thao tác xóa (chỉ gửi gốc của nhánh bị xóa).

## Task 2 — Database, API

Migration `retired_codes` và file `.down.sql`. `server/write/policy.ts`: `deleteItem`;
`server/write/create.ts`: `createItem(db, input): Promise<Item>`; `POST /api/items`. `seed --reset` xóa key đã bỏ.

## Task 3 — Store

`removeLater(id)`, `remove(id)`, `create(input)`; `Undo` thêm loại `delete`; `lifecycle.ts` xóa thật trước khi
trang ẩn.

## Task 4 — Giao diện

`components/AddButton.tsx`, `components/CreatePanel.tsx`, nút Xóa trong `DetailPanel`; `url.ts` thêm `new`;
phạm vi bị xóa thì lên cấp trên.

## Task 5 — Kiểm chứng và tài liệu

`npm test`, `npm run test:db`, `npm run build`, trình duyệt; BRD, `README.md`, `UI-DESIGN.md`,
`DATA_WRITE_POLICY.md`, `DATABASE_LOCAL.md`, `TRACEABILITY.md`, `CHANGE_LOGS.md`; `npm run version:stamp`.
