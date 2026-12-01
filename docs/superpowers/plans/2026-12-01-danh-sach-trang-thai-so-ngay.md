# Danh sách: thanh trượt %, Số ngày, cột trạng thái, thanh bên co giãn — Kế hoạch thực hiện

> Thực thi trong phiên bằng `superpowers:executing-plans` (theo `AGENTS.md`). Chủ dự án duyệt thiết kế và yêu
> cầu code ngày 2026-12-01.

**Mục tiêu:** làm đúng thiết kế
[2026-12-01-danh-sach-trang-thai-so-ngay-design.md](../specs/2026-12-01-danh-sach-trang-thai-so-ngay-design.md)
(REQ-20261201-02).

**Cách làm:** chỉ đổi giao diện; quy tắc %, ngày dùng nguyên `domain/` và `store/data.ts` (`setProgress`,
`setDuration`). Mỗi việc: viết test, chạy thấy fail, viết mã, chạy thấy pass.

**Công nghệ:** React, Tailwind, Radix Popover (mới, đã đồng ý), Zustand, Vitest, React Testing Library.

## Ràng buộc chung

- Không đổi database, API, quy tắc ghi.
- `src/shared/` không phụ thuộc module. Chữ giao diện tiếng Việt.
- Thanh bên: rộng nhất 256px, hẹp nhất 160px, bước phím 16px.
- Bảng không cuộn ngang khi khung từ khoảng 900px (cảm ứng khoảng 1000px).
- Commit một lần ở cuối, trên `main`, sau khi kiểm chứng đạt. Không push.

## Điểm cần soi khi review

- % lẻ (45) mở khung rồi đóng, hoặc bấm vào núm mà không kéo: không được tự làm tròn và lưu.
- Esc sau khi đổi bằng bàn phím: không lưu.
- Số ngày trống, 0, 3651, số lẻ: bỏ, giữ giá trị cũ.
- Độ rộng thanh bên lưu trong trình duyệt bị hỏng hoặc ngoài khoảng: dùng giá trị hợp lệ.
- Tên rất dài không có dấu cách: không đẩy bảng rộng ra.

## Việc 1. `PercentSlider`

**File:** tạo `src/shared/ui/PercentSlider.tsx`, `PercentSlider.test.tsx`; thêm `@radix-ui/react-popover`.

**Giao diện:** `PercentSlider({ value: number; label: string; onCommit: (value: number) => void })`. Nút mở có
chữ `{value}%`, tên là `label`; trong khung có `slider` tên `label` và 11 nút `0%`…`100%`.

- Test: mở khung; bấm chốt gọi `onCommit(70)` và đóng; kéo (đổi giá trị rồi `pointerup`) lưu số làm tròn tới
  bội 10; đang kéo chưa gọi; `pointerup` không đổi gì với 45 thì không gọi; mũi tên 45→50, →40; Home, End; Enter
  lưu; Esc không lưu, mở lại thấy 45; chọn đúng giá trị đang có thì không gọi.

## Việc 2. Danh sách: cột, Số ngày, gạch tên

**File:** sửa `modules/projects/views/ListView.tsx`; test mới `ListColumns.test.tsx`; sửa
`Progress.test.tsx` (ô % thành thanh trượt, giữ các tiêu chí còn áp dụng).

- Cột theo thứ tự `TT, Công việc, Trạng thái, Chuyển trạng thái, Bắt đầu, Kết thúc, Số ngày, %, Tiến độ`.
- Ô Trạng thái: `STATUS_LABEL`, class `uppercase text-center`; `font-bold` khi `in_progress`, `pending` hoặc
  `urgentShown`, còn lại `font-normal`.
- Số ngày: `NumberInput` tên `Số ngày của <tên>`, `min=1`, `max=MAX_DURATION`, `setDuration`.
- Tên `done`, `cancelled` có `line-through`; tiêu đề `uppercase text-center`.
- Test: thứ tự cột; chữ và độ đậm; đổi số ngày mục lá và mục cha (cấp dưới đổi, có cơ hội hoàn tác); giá trị
  sai bị bỏ; gạch tên; dòng ngoài nhóm đang chọn để trống.

## Việc 3. Vừa khung cửa sổ

**File:** `ListView.tsx`.

- `md:min-w-[900px] pointer-coarse:md:min-w-[1000px]`; độ rộng cột cố định, cột Công việc nhận phần còn lại; tên
  dùng `wrap-anywhere`, bỏ `truncate` và `title`.
- Kiểm bằng trình duyệt (Việc 5).

## Việc 4. Thanh bên co giãn

**File:** tạo `src/shared/layout/sidebarWidth.ts`, `ModuleFrame.test.tsx`; sửa `ModuleFrame.tsx`,
`ProjectsModule.tsx`.

**Giao diện:** `useSidebarWidth` (`width`, `setWidth(px)`; khóa `mypm-sidebar-width`), hằng `SIDEBAR_MIN=160`,
`SIDEBAR_MAX=256`, `SIDEBAR_STEP=16`; `ModuleFrame` thêm `sidebarResizable?: boolean`.

- Mép kéo: `separator` tên `Độ rộng thanh bên`, focus được, có `aria-valuenow/min/max`.
- Test: mặc định 256; mũi tên, Home, End, chặn hai đầu; kéo chuột; bấm đúp về 256; đọc lại giá trị đã lưu, giá
  trị hỏng hoặc ngoài khoảng được sửa; không bật thì không có mép kéo.

## Việc 5. Trình duyệt

Bản build, database `mypm_test`: 375, 768, 1024, 1366, 1920px; sáng và tối; đo cuộn ngang, kéo thanh bên, thanh
trượt, chiều rộng ô ngày.

## Việc 6. Tài liệu, kiểm chứng, commit

BRD 3.3, 3.4; UI-DESIGN; TRACEABILITY; CHANGE_LOGS; `npm run version:stamp`; `npm test`, `npm run test:db`,
`npm run build`; review diff; commit trên `main`, ghi mã commit.
