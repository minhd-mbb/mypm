# Công việc lặp lại trên Lịch — Kế hoạch thực hiện

> Thực thi trong phiên bằng `superpowers:executing-plans` (theo `AGENTS.md`). Chủ dự án duyệt thiết kế và yêu cầu
> làm ngày 2026-12-02.

**Mục tiêu:** làm đúng [thiết kế đợt D](../specs/2026-12-02-viec-lap-lai-design.md) (REQ-20261202-03).

**Cách làm:** hàm thuần `domain/recurrence.ts` trước (web và API dùng chung) → hai bảng và API (kiểm bằng test
database) → `sync/recurringApi.ts`, `store/recurring.ts` → `DateInput allowEmpty` → panel và phần nhập luật →
badge, Lịch tháng (FullCalendar), lưới tuần. Mỗi việc: viết test, chạy thấy fail, viết mã, chạy thấy pass.

**Công nghệ:** Hono, zod, Drizzle, PostgreSQL; React, Zustand, FullCalendar (đã có), Radix Dialog (đã có), Vitest.
Không thêm thư viện.

## Ràng buộc chung

- Luật: `unit` ∈ day, week, month, quarter, year; `every` 1–365; `monthMode` ∈ date, weekday; `weekday` 0–6 (0 = Chủ
  nhật); `nth` 1–5 (5 = cuối). Viết tắt 1–7 ký tự. Khoảng đọc dấu tối đa 62 ngày; `occurrencesBetween` tối đa 400 ngày.
- Việc To Do, In Progress có đủ các lần; Done, Cancelled, Hold chỉ còn các lần ≤ hôm nay (giờ máy).
- Mọi truy vấn lọc theo `user_id` của phiên. Không đọc `.env.local`; không ghi lên Supabase; kiểm trình duyệt chỉ dùng
  database test local. Chữ giao diện tiếng Việt. Không nghiệm thu điện thoại. Commit, push chỉ khi chủ dự án yêu cầu.

## Điểm cần soi khi review

- Ngày bắt đầu 31, 30, 29/2: tháng ngắn lấy ngày cuối; năm nhuận; luật `weekday` có tuần thứ 5 (không phải tháng nào cũng có).
- Người dùng A đọc, sửa, xóa, đánh dấu việc của người dùng B (hai tài khoản trong test database): không được.
- Đánh dấu ngày không phải lần xuất hiện, ngày tương lai, ngày trước ngày bắt đầu, ngày sau ngày kết thúc: 409.
- Sửa luật khi đã có dấu: dấu cũ còn trong database, không hiện ở ngày không còn là lần xuất hiện, hiện lại nếu luật đổi lại.
- Chuyển tháng liên tục ở Lịch: không tải trùng, không để kết quả cũ đè kết quả mới; panel đang mở không mất chữ đã gõ.

## Task 1: Luật lặp (`domain/recurrence.ts`)

**File:** tạo `src/modules/projects/domain/recurrence.ts`, `recurrence.test.ts`.

**Interfaces:**

- `type Unit = 'day' | 'week' | 'month' | 'quarter' | 'year'`; `UNITS`; `UNIT_LABEL: Record<Unit, string>`.
- `interface Rule { unit: Unit; every: number; monthMode: 'date' | 'weekday'; weekday: number; nth: number }` — `monthMode`,
  `weekday`, `nth` chỉ có nghĩa với month, quarter, year (giá trị mặc định vẫn có mặt ở mọi luật).
- `interface RecurringTask { id: string; name: string; abbr: string; status: Status; assignee: string; description: string;
  start: string; end: string | null; rule: Rule }`.
- `occursOn(task: RecurringTask, date: string, today?: string): boolean` — `today` (mặc định `todayIso()`) cho quy tắc trạng thái.
- `occurrencesBetween(task, from, to, today?): string[]` — ném lỗi khi khoảng quá 400 ngày.
- `nextOccurrences(task, from, count, today?): string[]` — tìm trong 5 năm.
- `defaultRule(start: string): Rule` — mỗi 1 tuần; `monthMode: 'date'`, `weekday` và `nth` lấy từ `start`.
- `ruleProblem(task): string | null` — câu báo lỗi nhập (tên trống, viết tắt, `every`, ngày kết thúc…).
- `MAX_ABBR_LENGTH = 7`, `MAX_EVERY = 365`, `MAX_SPAN_DAYS = 400`.

- [ ] Test: mỗi kiểu (ngày mỗi 1 và mỗi 3; tuần mỗi 1 và mỗi 2; tháng `date` mỗi 1 và mỗi 2; quý; năm; `weekday` thứ Hai đầu tiên,
  thứ Sáu cuối cùng, tuần thứ 4); ngày bắt đầu 31 rơi vào tháng 30, 28, 29 ngày; 29/2 mỗi năm; `weekday` có `nth` 5 =
  cuối kể cả tháng chỉ có 4 tuần đủ; biên ngày bắt đầu, kết thúc (gồm cả hai đầu), trước bắt đầu và sau kết thúc không có;
  Done, Cancelled, Hold chỉ có các lần ≤ hôm nay; To Do, In Progress có tương lai; `occurrencesBetween` đúng thứ tự và ném khi
  quá 400 ngày; `nextOccurrences`; `defaultRule`; `ruleProblem` (tên trống hoặc chỉ khoảng trắng, viết tắt trống hoặc 8 ký tự,
  `every` 0 và 366, kết thúc trước bắt đầu, luật đúng thì `null`).

## Task 2: Hai bảng (migration 0008)

**File:** `server/db/schema.ts`; `server/migrations/0008_*.sql` (sinh bằng `npm run db:generate -- --name recurring`) và
`.down.sql` viết tay; sửa `schema.db.test.ts`.

- [ ] Test (database): lên, xuống, lên lại (`rollbackLast` trả `0008_recurring`); `recurring_tasks` từ chối: tên trống, tên 201 ký tự,
  viết tắt rỗng và 8 ký tự, trạng thái lạ, `every` 0 và 366, `unit` lạ, `month_mode` lạ, `weekday` 7, `nth` 0 và 6, kết thúc trước
  bắt đầu, `user_id` không có thật; nhận hàng hợp lệ và `end_date` rỗng; xóa người dùng kéo theo xóa việc; `recurring_marks`: khóa chính
  `(task_id, on_date)` chặn trùng, `task_id` không có thật bị từ chối, xóa việc kéo theo xóa dấu.
- [ ] Viết hai bảng trong `schema.ts` (các hằng giới hạn lấy từ `domain/recurrence.ts`); sinh migration; `.down.sql`: xóa
  `recurring_marks` rồi `recurring_tasks`.

## Task 3: API

**File:** tạo `server/recurring/store.ts`, `server/recurring/routes.ts`; sửa `server/app.ts` (mount `/recurring`). Test:
`server/recurring/routes.test.ts` (không database), `server/recurring/routes.db.test.ts`.

**Interfaces:** `recurringRoutes({ withDb })`; trong `store.ts`: `list(db, userId, from, to): Promise<{ tasks: RecurringTask[]; marks: Record<string, string[]> }>`,
`create(db, userId, task): Promise<RecurringTask>` (gửi lại cùng `id` của chính mình thì trả bản đã có; của người khác thì `RuleError`),
`update(db, userId, id, fields): Promise<RecurringTask>`, `remove(db, userId, id)`, `mark(db, userId, id, date, today: string)`, `unmark(db, userId, id, date)`.

- [ ] Test không chạm database: các đầu vào sai (thiếu hoặc sai ngày `from`, `to` hoặc khoảng 63 ngày; tên, viết tắt, `every`, luật mâu thuẫn
  như `monthMode` đi với `day`, trường lạ, ngày không tồn tại, kết thúc trước bắt đầu; `id` sai dạng) → 400; thân quá 8 KB → 413; không phải
  JSON → 415; cross-site → 403; chưa đăng nhập → 401; ngày trong đường dẫn sai dạng → 400.
- [ ] Test (database): tạo rồi đọc lại đủ trường, `description` có chữ đặc biệt; gửi lại cùng `id` không tạo trùng; sửa một phần; xóa kéo theo
  dấu; `GET` chỉ trả việc của mình và dấu trong khoảng; đánh dấu: đúng ngày → 204 và đọc lại thấy, đánh dấu lần hai → 204 không trùng, ngày không
  phải lần xuất hiện, ngày tương lai, trước ngày bắt đầu, sau ngày kết thúc → 409; bỏ đánh dấu → 204; việc của người khác: đọc, sửa, xóa, đánh dấu
  đều không có tác dụng (sửa và đánh dấu 409, xóa 204 nhưng còn nguyên); sửa luật rồi dấu cũ còn trong bảng.
- [ ] Viết mã: ngày xuất hiện kiểm bằng `occursOn` (có `today` do server tính, UTC cộng một ngày); mọi giá trị đi bằng tham số.

## Task 4: Phía giao diện: API client, store, FakeApi

**File:** tạo `src/modules/projects/sync/recurringApi.ts`, `store/recurring.ts`; sửa `src/test/api.ts`. Test:
`sync/recurringApi.test.ts`, `store/recurring.test.ts`.

**Interfaces:**

- `recurringApi.ts`: `fetchRecurring(from, to)`, `createRecurring(task)`, `updateRecurring(id, fields)`, `deleteRecurring(id)`,
  `markOccurrence(id, date)`, `unmarkOccurrence(id, date)`; phản hồi được kiểm; lý do API từ chối ném `Rejected`.
- `store/recurring.ts` (`useRecurring`): `tasks: Record<string, RecurringTask>`, `marks: Record<string, true>` (khóa `<mã>@<ngày>`),
  `range: { from; to } | null`, `load(from, to): Promise<void>` (kết quả cũ hơn lần tải sau không đè), `save(task): Promise<Result>` (tạo hoặc sửa),
  `remove(id): Promise<Result>`, `setMark(id, date, done): Promise<Result>`; `Result = { ok: true } | { ok: false; error: string }`.
  Mọi thao tác chỉ đổi store sau khi API nhận.

- [ ] Test: API client kiểm phản hồi sai (việc thiếu trường, dấu sai dạng); store: `load` đặt việc và dấu, lỗi thì giữ nguyên và không ném; hai lần `load`
  đổi khoảng liên tục thì kết quả của lần cũ không đè; `save` tạo mới rồi sửa; lỗi trả câu báo và không đổi store; `remove` xóa luôn dấu của việc;
  `setMark` bật và tắt, lỗi giữ nguyên.

## Task 5: `DateInput allowEmpty`

**File:** `src/shared/ui/DateInput.tsx`, `DateInput.test.tsx`.

**Interfaces:** `allowEmpty?: boolean` (mặc định `false`): ô rỗng là giá trị hợp lệ, `onCommit('')`.

- [ ] Test: có `allowEmpty` thì xóa hết chữ rồi Enter hoặc rời ô gọi `onCommit('')`; không có thì hành vi cũ (giá trị rỗng không được nhận); `min` vẫn áp cho giá trị không rỗng.

## Task 6: Phần nhập luật và panel

**File:** tạo `components/RecurrenceField.tsx`, `components/RecurringPanel.tsx`. Test: `components/RecurrenceField.test.tsx`,
`components/RecurringPanel.test.tsx`.

**Interfaces:**

- `RecurrenceField({ value: Rule; start: string; onChange(rule: Rule): void })`.
- `RecurringPanel({ taskId: string | null; date: string | null; onClose(): void })` — `taskId` rỗng là tạo mới; `date` là ngày của lần xuất hiện đang xem.

- [ ] Test `RecurrenceField`: đổi `every` và đơn vị; tháng, quý, năm mới có chọn cùng ngày hay theo thứ; chọn theo thứ thì có hai ô thứ và tuần
  thứ mấy; đổi sang đơn vị khác không làm mất `weekday`, `nth`; `every` ngoài 1–365 bị đánh dấu không hợp lệ.
- [ ] Test `RecurringPanel`: tạo mới (mặc định bắt đầu hôm nay, luật mặc định tuần, Save khóa tới khi đủ tên và viết tắt, viết tắt tối đa 7 ký tự, kết thúc trước
  bắt đầu thì khóa), xem trước 3 lần tới đổi theo luật, Save gọi API rồi đóng và báo; mở việc có sẵn, sửa, Reset, đóng khi còn sửa thì hỏi
  Lưu, Bỏ, Ở lại; Xóa có hộp xác nhận nêu dấu cũng mất; lỗi lưu thì ở lại và giữ chữ; mục "Lần ngày …" nêu đúng bốn tình trạng, nút đánh
  dấu và bỏ đánh dấu gọi API ngay, khóa với ngày tương lai, ẩn khi ngày đó không còn là lần xuất hiện.

## Task 7: Badge, Lịch tháng, lưới tuần

**File:** tạo `components/OccurrenceBadge.tsx`, `components/RecurringWeek.tsx`; sửa `views/CalendarView.tsx`. Test:
`components/OccurrenceBadge.test.tsx`, `components/RecurringWeek.test.tsx`, sửa `views/CalendarView.test.tsx`.

**Interfaces:**

- `occurrenceState(task, date, marked: boolean, today: string): 'done' | 'missed' | 'today' | 'future'` (trong `domain/recurrence.ts`).
- `OccurrenceBadge({ task: RecurringTask; date: string; marked: boolean; onOpen(taskId: string, date: string): void })`.
- `RecurringWeek({ onOpen(taskId, date): void; onAdd(): void })`.

- [ ] Test: `occurrenceState` bốn trạng thái; badge: chữ viết tắt, icon và `aria-label` theo trạng thái, bấm gọi `onOpen`; lưới tuần: 15 cột
  T-4 … T+10 đúng ngày, ngày quá khứ có nền `bg-page`, hôm nay có viền, một hàng mỗi việc, badge đúng ngày và đúng trạng thái, việc Done/Cancelled
  không có lần nào trong khung thì ẩn, rỗng thì hiện gợi ý, nút Hôm nay, nút Thêm Công việc.
- [ ] Test `CalendarView`: có nút Thêm Công việc cạnh Hôm nay; chuyển Tháng / Tuần; badge hiện trong ô ngày đúng; bấm badge mở panel kèm đúng ngày; Thêm Công việc mở
  panel trống; đổi tháng tải lại theo khoảng mới.

## Task 8: Tài liệu, kiểm chứng

- [ ] BRD (3.4 Lịch tháng, 3.7, mục mới REC), UI-DESIGN (mục 4, 5.0, 8), DATA_WRITE_POLICY, TRACEABILITY, CHANGE_LOGS; sửa các mô tả "Lịch chưa hiện công việc".
- [ ] `npm run version:stamp`; `npm test`; `npm run test:db`; `npm run build`.
- [ ] Database test local, cổng riêng: tạo việc từng kiểu lặp, xem trước đúng, badge trên Lịch tháng và Tuần, đánh dấu và bỏ đánh dấu, sửa luật, xóa việc; sáng và tối;
  console không lỗi.
