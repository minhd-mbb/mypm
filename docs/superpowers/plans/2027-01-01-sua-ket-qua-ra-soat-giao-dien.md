# Sửa kết quả rà soát giao diện 2027-01-01

> Làm theo `superpowers:executing-plans`, TDD, ngay trên `main` (AGENTS.md), không commit khi chưa được yêu cầu.

**Goal:** Sửa 2 lỗi Critical và 4 lỗi Noticeable chủ dự án đã chọn.

**Spec:** [báo cáo rà soát](../../../.unslop-anything/visits/2027-01-01-0912-app.md) — đề xuất trong đó là thiết kế
đã được chủ dự án đồng ý ("Sửa hết Critical, Noticeable; thêm Lịch, Mindmap, Lặp lại, thanh công cụ").

## Global Constraints

- Không đổi `domain/`, `sync/`, `server/`, API, database, quyền, khóa localStorage.
- Giữ quy tắc BRD: CAL-02 (mỗi ô ngày tối đa 4 mục rồi "+n"), REC-09 (phạm vi việc lặp lại).
- Không thêm thư viện. Không bỏ nút nào.
- Bố cục điện thoại (375px) giữ như cũ.
- Định dạng ngày (`DateInput`) **không sửa** trong đợt này, bàn riêng.

## Review Focus

- Tên rất dài hoặc không có dấu cách: xuống dòng, không đẩy nút ra ngoài thẻ.
- Mindmap rất rộng (mở đến Subtask): lần mở đầu vẫn thấy node gốc, không phải khúc giữa.
- Việc lặp lại gán Project nhiều hơn một: mỗi Project một nút.
- Thanh công cụ một hàng: vẫn cuộn tới được mọi nút bằng bàn phím.
- Màn cao bình thường: thanh công cụ không đổi.

## Tasks

1. **Hôm nay** (`TodayView.tsx`): tên mục và mục con `line-clamp-2` + `title`; khối tên `sm:basis-80` để trạng
   thái, Check-in xuống hàng khi hẹp.
2. **Gantt** (`GanttView.tsx`, `TreeRow.tsx`): dưới `md` cột Tên `clamp(10rem,45vw,18rem)` thay cho 160px;
   `TreeRow` thêm `revealOnFocus`: focus bàn phím thì tên hiện đủ.
3. **Lịch tháng** (`CalendarView.tsx`): tên tối đa 2 dòng, icon và nhãn cấp nằm cùng dòng đầu. Vẫn 4 mục mỗi ô.
4. **Mindmap** (`shared/mindmap/readableViewport.ts`, `MindmapCanvas.tsx`): lần mở đầu và khi đổi "Mở đến",
   lọc: zoom 0,85–1; cây rộng hơn khung thì canh trái để thấy gốc. Nút khớp màn hình giữ nguyên.
5. **Lặp lại** (`RecurringView.tsx`): ở MyPM, dưới câu giải thích có nút tới từng Project đang có việc.
6. **Thanh công cụ** Danh sách, Gantt, Lịch (`index.css` lớp `ui-view-toolbar`): màn cao tối đa 500px thì một
   hàng cuộn ngang.

Kiểm chứng: `npm test`, `npm run build`, xem trên bản chạy thử dữ liệu giả ở 1280×800, 768 và 640×400.
