# Project key dài hơn, nút khoanh khung, Assignee — Kế hoạch thực hiện

> Thực thi trong phiên bằng `superpowers:executing-plans` (theo `AGENTS.md`). Chủ dự án duyệt thiết kế và yêu cầu
> làm ngày 2026-12-01.

**Mục tiêu:** làm đúng
[thiết kế đợt A](../specs/2026-12-01-key-khung-assignee-design.md) (REQ-20261201-05, -06, -07).

**Cách làm:** quy tắc key đặt trong `domain/identity.ts` dùng chung cho giao diện, API và schema database. Assignee
đi cùng đường với Tên, Mô tả (bản nháp → Save → `POST /api/changes`). Nút khung chỉ đổi `focus` trong store giao
diện. Mỗi việc: viết test, chạy thấy fail, viết mã, chạy thấy pass.

**Công nghệ:** React, Zustand, Hono, zod, Drizzle, Vitest, React Testing Library. Không thêm thư viện.

## Ràng buộc chung

- Project key `^[A-Z0-9]{1,12}$`; Space key `^[A-Z]{1,8}$`; duy nhất chung, không cấp lại.
- Assignee tối đa 100 ký tự, bỏ khoảng trắng đầu cuối, để trống được.
- Không đọc `.env.local`; không chạy lệnh ghi lên Supabase. Mọi lệnh database đặt `DB_TARGET=local` hoặc dùng
  database test.
- Chữ giao diện tiếng Việt. Không nghiệm thu giao diện điện thoại.
- Commit, push chỉ khi chủ dự án yêu cầu (bỏ bước commit của skill).

## Điểm cần soi khi review

- Dán key có khoảng trắng, dấu gạch, chữ thường, chữ có dấu: lọc trước rồi mới cắt 12 ký tự.
- Mục đang khoanh mất hết cấp dưới (xóa, lọc): không còn khung, dòng hiện đủ.
- Nhóm khoanh đã nhớ từ trước, nhánh đang đóng: khung một dòng, bỏ được bằng nút.
- Assignee chỉ thêm khoảng trắng thì không coi là thay đổi; xóa trắng người đang có thì lưu chuỗi rỗng.
- Dữ liệu không có `assignee` (mục cũ): ô trống, không lỗi.

## Task 1: Quy tắc Project key (REQ-20261201-05)

**Files:** `src/modules/projects/domain/identity.ts`, `domain/validate.ts`, `components/CreatePanel.tsx`,
`server/write/schema.ts`, `server/db/schema.ts`. Test: `identity.test.ts`, `validate.test.ts`,
`CreateDelete.test.tsx`, `server/write/schema.test.ts`.

**Interfaces (thay `CODE_PATTERN`):**

- `CODE_PATTERNS: Record<'space' | 'project', RegExp>`, `CODE_MAX: Record<'space' | 'project', number>`.
- `isValidCode(type: ItemType, code: string): boolean` — loại khác `project` theo quy tắc Space.
- `cleanCode(type: 'space' | 'project', raw: string): string` — viết hoa, bỏ ký tự ngoài tập, cắt theo `CODE_MAX`.

- [ ] Test: `isValidCode` nhận `A1`, `2026`, 12 ký tự cho Project, từ chối 13 ký tự, `a`, `A B`, `A-1`, rỗng; Space
  từ chối `A1`, 9 ký tự. `cleanCode('project', 'abc - def 2026 xyz')` = `ABCDEF2026XY`; chữ có dấu bị bỏ.
- [ ] Test: `isItems` nhận Project key `ABC1`; bảng thêm Project nhận `ab1 c-2` thành `AB1C2`; Space vẫn bỏ số.
- [ ] Test: `parseNewItem` nhận Project key 12 ký tự chữ số; từ chối 13; `parentId: null` kèm key có số bị từ chối.
- [ ] Viết mã. Ô nhập bỏ `maxLength` (cắt trong `cleanCode`); câu gợi ý theo cấp: Project
  `Từ 1 đến 12 ký tự A–Z hoặc 0–9, không đổi được sau khi tạo.`, Space giữ câu cũ.
- [ ] `schema.ts`: `items_code_check` = `case when type = 'project' then code ~ <Project> else code ~ <Space> end`.

## Task 2: Assignee ở domain, store, API (REQ-20261201-07)

**Files:** `domain/types.ts`, `domain/changes.ts`, `domain/validate.ts`, `sync/diff.ts`, `sync/policy.ts`,
`store/data.ts`, `store/drafts.ts`, `server/write/{schema,policy}.ts`, `server/read/items.ts`,
`server/db/{schema,rows}.ts`.

**Interfaces:** `Item.assignee?: string` (vắng là trống); `MAX_ASSIGNEE_LENGTH = 100`;
`PatchFields` thêm `assignee`; `TextField = 'name' | 'description' | 'assignee'`; `changedText` trả `assignee` đã
cắt khoảng trắng.

- [ ] Test: `diffItems` gửi `assignee` khi đổi, không gửi khi vắng so với rỗng; `isTextChange` đúng với `assignee`;
  `isItems` từ chối `assignee` không phải chữ hoặc dài 101; `changedText` bỏ qua khoảng trắng thừa;
  `parseChangeSet` nhận chuỗi rỗng và 100 ký tự, từ chối 101, số, ký tự NUL.
- [ ] Viết mã. `rows.ts`: `assignee ?? ''`; đọc: `nullif(assignee, '')` trong phần bỏ giá trị rỗng; ghi: thêm một
  dòng `case` như `description`; schema: `text not null default ''`, check `items_assignee_check`
  `char_length(assignee) <= 100`.

## Task 3: Migration 0006

**Files:** `server/migrations/0006_*.sql` (sinh bằng `npm run db:generate -- --name assignee_project_key`), file
`.down.sql` viết tay, `meta/`. Test: `server/db/schema.db.test.ts`, `server/write/{apply,create}.db.test.ts`,
`server/read/items.db.test.ts`.

- [ ] Test (database): hoàn lại `0006` rồi lên lại; Project nhận key `A1B2C3D4E5F6`, từ chối 13 ký tự; Space từ
  chối key có số; assignee 101 ký tự bị từ chối; ghi và đọc lại assignee, rỗng thì vắng; tạo Project key có số qua
  API; hoàn lại khi đã có key mới thì lỗi và giữ nguyên.
- [ ] `.down.sql`: bỏ check và cột `assignee`, trả `items_code_check` về `^[A-Z]{1,8}$`; đầu file ghi điều kiện
  rollback.
- [ ] `npm run test:db`.

## Task 4: Ô Assignee ở bảng chi tiết

**Files:** `components/DetailPanel.tsx`. Test: `DetailSave.test.tsx`.

- [ ] Test: ô `Assignee` dưới ô Tên, `maxLength` 100; gõ chưa lưu, Save gửi giá trị đã cắt khoảng trắng; Reset trả
  giá trị cũ; xóa trắng gửi `''`; đóng bảng khi chưa lưu thì hỏi; mục cha cũng có ô.
- [ ] Viết mã; câu ở hộp hỏi thành `Thông tin đã sửa nhưng chưa lưu.`.

## Task 5: Nút khoanh khung (REQ-20261201-06)

**Files:** `domain/outline.ts`, `views/ListView.tsx`. Test: `outline.test.ts`, `ListView.test.tsx`,
`ListFilter.test.tsx` (test mở bằng mũi tên đổi sang bấm chỗ trống hoặc nút khung, vì yêu cầu đổi).

**Interfaces:** `branchRange(rows: readonly { id; depth; expandable }[], id): { from; to } | null` — `null` khi
không có dòng đó hoặc dòng không có cấp dưới để hiện; nhánh đóng cho khung một dòng.

- [ ] Test: nút `Khoanh nhánh` có `aria-pressed`, không đổi số dòng; bấm lại thì bỏ; nhánh đóng khoanh một dòng; mở
  đóng chính nó hoặc nhánh con giữ khung; bấm bất cứ đâu ở dòng ngoài khung thì bỏ khung và thao tác vẫn chạy; nút
  khung của mục khác thì chuyển; mục mất cấp dưới thì không còn khung; "Mở đến" bỏ khung.
- [ ] Viết mã: nút trong `ListView` (không phải component mới), icon `SquareDashed`, `Tooltip` `Khoanh nhánh`, mục
  không có cấp dưới giữ chỗ trống; bỏ khung ở `onClickCapture` của dòng ngoài nhóm.

## Task 6: Tài liệu, kiểm chứng

- [ ] BRD (3.1, 3.1.1, 3.3, 3.4, THEM-03), UI-DESIGN (mục 4, 8), DATA_WRITE_POLICY, TRACEABILITY, CHANGE_LOGS.
- [ ] `npm run version:stamp`; `npm test`; `npm run test:db`; `npm run build`.
- [ ] Database local (`DB_TARGET=local`): migrate, chạy `npm run dev`, đi ba luồng, sáng và tối, console không lỗi.
