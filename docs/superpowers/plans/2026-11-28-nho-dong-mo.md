# Kế hoạch: lọc giữ đóng mở, nhớ trạng thái trên trình duyệt

**Mục tiêu:** REQ-20261128-29 (chỉnh), -32.
**Spec:** [thiết kế](../specs/2026-11-28-nho-dong-mo-design.md) (đã duyệt).
**Cách làm:** TDD, trong phiên, không subagent, không commit khi chưa được yêu cầu.

## Ràng buộc

- Không thêm thư viện. Không lưu bộ lọc.
- Dữ liệu đọc từ trình duyệt là không tin cậy: chỉ nhận khóa đúng dạng, giá trị đúng kiểu, có giới hạn số mục.

## Điểm dễ sót (phải có test)

1. Áp, đổi, bỏ bộ lọc không làm đổi trạng thái đóng mở và nhóm làm nổi.
2. Dòng đầu nhóm làm nổi bị lọc mất rồi hiện lại.
3. Dữ liệu lưu hỏng hoặc mã không còn tồn tại.
4. Vào bằng địa chỉ có sẵn phạm vi thì địa chỉ được ưu tiên.

## Task 1 — Lọc

`useOutline`: bỏ `filteredExpanded`, dùng `expanded` cho cả lúc lọc; trả `filtering`.
`rowTone(node, highlight)`, `markClass(node, highlight)`: mục đã đóng không mờ khi đang lọc, Cancelled giữ gạch
ngang và viền đứt.

## Task 2 — Nhớ trạng thái

`store/ui.ts`: lưu `lastView`, `lastScope`, `expanded`, `focus` (khóa: id phạm vi hoặc chuỗi rỗng),
`sidebarOpen`. `ListView` đọc `focus`; `Sidebar` đọc `sidebarOpen`, mặc định Project đóng; `DefaultView` dùng
`lastScope` khi địa chỉ không có tham số.

## Task 3 — Kiểm chứng và tài liệu

`npm test`, `npm run build`, trình duyệt; BRD, `UI-DESIGN.md`, `TRACEABILITY.md`, `CHANGE_LOGS.md`;
`npm run version:stamp`.
