# Kế hoạch: sửa ngày và số ngày của mục cha

**Mục tiêu:** REQ-20261128-31.
**Spec:** [thiết kế](../specs/2026-11-28-ngay-muc-cha-design.md) (đã duyệt).
**Cách làm:** TDD, trong phiên, không subagent, không commit khi chưa được yêu cầu.

## Ràng buộc

- Co giãn hai mốc của mục cuối nhánh đang tham gia tính ngày: `a = làm tròn(o × D'/D)` trong `[0, D'−1]`,
  `b = làm tròn((o+d) × D'/D)` trong `[a+1, D']`.
- Cancelled giữ nguyên (trừ khi mọi con đều Cancelled). Số ngày nhập: 1–3650.
- Co giãn thì Hoàn tác 10 giây, không xác nhận; dời cả nhánh thì không.
- Không đổi API, database, không thêm thư viện.

## Điểm dễ sót (phải có test)

1. Gõ ngày bằng bàn phím: giá trị đang gõ dở không được co giãn nhánh; chỉ áp dụng khi rời ô hoặc Enter.
   Chọn trong lịch thì áp dụng ngay. (Phát hiện khi lập kế hoạch; áp dụng cho mọi ô ngày.)
2. Cha sau khi co giãn đúng bằng ngày vừa nhập; không mục con nào vượt ra ngoài.
3. Nhánh nhiều cấp, có nhánh giữa toàn Cancelled.
4. Bắt đầu mới muộn hơn ngày kết thúc của cha: dời cả nhánh.
5. Hoàn tác trả đúng mọi ngày cũ; thao tác khác sau đó xóa cơ hội hoàn tác.

## Task 1 — Quy tắc (`domain/tree.ts`, `domain/dates.test.ts`)

```ts
const MAX_DURATION = 3650
resizeSubtree(items, id, start, end): Items
setRange(items, id, start, end): Items          // mục lá: setLeafDates; mục cha: resizeSubtree
changeStart(items, id, start): Items            // muộn hơn kết thúc: cha dời cả nhánh, lá thành 1 ngày
changeDuration(items, id, days): Items          // giữ bắt đầu
restoreDates(items, previous: Record<string, { start; end }>): Items
```

## Task 2 — Store và Hoàn tác

`Undo = StatusUndo | DatesUndo` (phân biệt bằng `kind`); `setStart`, `setDates`, `setDuration`;
`undoStatus` đổi tên thành `undoLast`; thông báo `Đã co giãn ngày của N mục cấp dưới.`

## Task 3 — Ô nhập, Danh sách, bảng chi tiết

`shared/ui/DateInput.tsx` (điểm 1); `components/DurationInput.tsx`; Danh sách có ô ngày cho mục cha;
bảng chi tiết bỏ nhãn "dời cả nhánh", mở ô Kết thúc, thêm ô Số ngày.

## Task 4 — Gantt và Lịch

Mép thanh Gantt cho mọi mục; kéo mép mục cha xem trước cả nhánh. Lịch cho kéo mép mọi sự kiện.

## Task 5 — Kiểm chứng và tài liệu

`npm test`, `npm run build`, trình duyệt; BRD (BR-04, BR-09, mục 3.3, 3.4), `README.md`, `UI-DESIGN.md`,
`DATA_WRITE_POLICY.md`, `TRACEABILITY.md`, `CHANGE_LOGS.md`; `npm run version:stamp`.
