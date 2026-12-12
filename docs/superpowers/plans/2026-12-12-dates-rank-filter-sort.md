# Kế hoạch: ngày không bắt buộc, Rank, lọc 3 chế độ, sort, Tokyo Night

Spec: `docs/superpowers/specs/2026-12-12-dates-rank-filter-sort-design.md`. Trong phiên, TDD, không commit.

## Review Focus
- Mục cha có con thiếu ngày: không ra ngày sai, không `NaN`.
- Kéo đổi Rank khi đang lọc: không đẩy mục qua mục bị ẩn.
- API `rank` chặn mã lạ, trùng, khác cha, người không có quyền.
- Đăng nhập lại, gửi lại thay đổi Rank: không nhân đôi.
- Migration xuống: điền ngày trước khi đặt lại `NOT NULL`.

## Task
1. `tokens.css` khối tokyo; `themeContrast.test.ts`.
2. `domain/filter.ts` (`excluded`, `cycleStatus`, `cycleUrgent`), `store/ui.ts`, `StatusLegend`.
3. `domain/order.ts` (bỏ xếp theo ngày, `order`), `store/data.ts` (`rank`), `sync/diff.ts`, `server/write/*`.
4. `domain/sort.ts`, `ListView`.
5. `domain/types|tree|validate|bulk|quick`, các màn hình, `server`, migration `0013`.
6. `GanttView`.
