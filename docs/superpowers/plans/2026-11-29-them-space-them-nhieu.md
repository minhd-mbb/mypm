# Kế hoạch: thêm Space, thêm nhiều mục, thanh trạng thái, Save đóng bảng

**Spec:** [thiết kế](../specs/2026-11-29-them-space-them-nhieu-design.md) (đã duyệt). Dùng
`superpowers:executing-plans`, TDD, trong phiên. Không commit khi chưa được yêu cầu.

## Global Constraints

- Không thêm thư viện, không đổi schema. Không đưa tên tổ chức hay dữ liệu thật vào repo; không ghi dữ liệu thật.
- Tối đa 50 dòng mỗi lần thêm nhiều; tiêu đề 1–200 ký tự; số ngày 1–3650.
- Số truy vấn của tạo hàng loạt không tăng theo số dòng; tất cả hoặc không gì.
- Quy tắc đọc chữ nằm ở `domain/`; giao diện đi qua `store/`.

## Review Focus

1. Tiêu đề chứa dấu phẩy, số, hoặc chỉ là số không bị cắt sai.
2. Dòng nhảy cấp, dòng đầu có dấu, quá cấp cho phép đều báo đúng dòng.
3. Một mục sai ở API thì không mục nào được tạo; gửi cha trỏ tới mục phía sau bị từ chối.
4. Lưu lỗi thì bảng ở lại, chữ còn nguyên, không báo thành công.
5. Đổi sang mục khác trong lúc đang lưu thì bảng mới không bị đóng.

## Task 1: Đọc chữ (`domain/bulk.ts` + test)

```ts
MAX_BULK_LINES = 50
canBulk(type: ItemType): boolean                       // epic, task, subtask
interface BulkRow { line; depth; type: ItemType | null; parent: number | null; name; start; end;
                    rolled: { start; end } | null; error: string | null }
parseBulk(text, { type, parent: { start, end }, today }): { rows: BulkRow[]; problem: string | null }
```
Test từng dòng của bảng đặc tả mục 5, gồm ví dụ mục 5.1.

## Task 2: API

`domain/changes.ts`: `NewItem.parentId: string | null`; `NewBatch = { parentId; items: { id; parent: number | null;
name; start; end }[] }`. `server/write/schema.ts`: `parseNewBatch`. `server/write/create.ts`: tạo Space khi
`parentId` là null; `createBatch(db, batch): Promise<Item[]>` (khóa cha, một câu chèn). Route
`POST /api/items/batch` → 201 `{ items }`. Test database: Space (key trùng, key đã bỏ), cụm 3 cấp (số, thứ tự,
`last_child_no`), sai cấp, mã trùng → không tạo gì.

## Task 3: Lớp dữ liệu web

`sync/api.ts`: `createItems(batch)`. `store/data.ts`: `createMany(batch): Promise<CreateResult>`. API giả của test.

## Task 4: Thanh bên và thêm Space

`url.ts`: `new=root` (`ROOT_PARENT`). `Sidebar`: `MyPM`, nút `Thêm Space`. Đổi nhãn đầu trang, Mindmap.
`CreatePanel`: nhận gốc; `Space key`; lưu xong chuyển phạm vi (thay địa chỉ).

## Task 5: Thêm nhiều

`shared/ui/SegmentedControl.tsx`; `components/BulkForm.tsx`, `BulkReview.tsx`; nháp giữ chữ; dấu `*` bằng lớp
`required` và `aria-required`.

## Task 6: Thanh trạng thái, Save đóng bảng

`shared/lib/notice.ts` (store), `shared/ui/FooterNotice.tsx`; `VersionFooter` đổi hai bên; `Saved`. Chi tiết:
lưu xong và hết bản nháp thì đóng, báo kết quả; đang xem mục khác thì không đóng.

## Task 7: Kiểm chứng

Trình duyệt trên database `_test` (1366px, 375px, sáng, tối); tài liệu; `version:stamp`; `npm test`,
`npm run test:db`, `npm run build`.
