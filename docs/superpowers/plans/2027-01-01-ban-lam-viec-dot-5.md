# Bàn làm việc — đợt 5: Báo cáo, Cài đặt, Mindmap, Notes

> Thực thi trong phiên (`superpowers:executing-plans`), mỗi việc viết test trước (TDD). Không commit.

**Goal:** Báo cáo và Cài đặt dùng bảng phẳng và cùng kiểu đầu trang, hàng lọc với các màn khác.

**Spec:** [thiết kế bàn làm việc](../specs/2027-01-01-ban-lam-viec-design.md) §7.7 – §7.10.

## Global Constraints

- Không đổi API, database, quyền, cách lưu, DateInput; không thêm thư viện, màu, font, icon ngoài `icons.tsx`.
- Bốn theme, chữ đạt 4,5:1, focus thấy được; chữ IN HOA chỉ ở tiêu đề cột (cập nhật danh sách trong guardrail).

## Review Focus

- Người không được dùng Dự án: báo cáo vẫn đọc được, tên việc là chữ thường.
- Việc chưa có hạn: cột Còn lại để trống, không ghi số sai.
- Không tải được ngày lễ: cột Còn lại vẫn có số (chỉ trừ cuối tuần), như màn Hôm nay.
- Bảng người dùng: bấm đâu trên dòng cũng mở, bàn phím Tab tới tên.
- Chuyển tab của user khi có thay đổi chưa lưu vẫn hỏi.

## Tasks

### Task 1: Báo cáo

- `ReportTabs` đưa vào `ModuleFrame tabs`; hàng tiêu chí dùng `ToolbarButton count alert` (Quá hạn lớn hơn 0).
- Danh sách thành bảng `aria-label="Công việc"`: Công việc, Trạng thái, Kết thúc, Còn lại (`DaysLeft`, xuất từ
  `projects/index.ts`), %.
- Check-in: rãnh Tuần/Tháng, nút kỳ trước, sau, Hôm nay kiểu thanh công cụ. Lưới, nhật ký giữ nguyên.
- Test: `DueReportView.test.tsx`, `CheckInReportView.test.tsx`.

### Task 2: Cài đặt

- Giao diện: `SegmentedControl` bốn theme. Giao diện, Dữ liệu, chi tiết user: bỏ khung card.
- Người dùng: bảng Tên đăng nhập, Vai trò, Trạng thái. Ngày lễ: bảng Ngày, Thứ, Tên ngày lễ, nút xóa.
- Test: `SettingsModule.test.tsx`, `UsersScreens.test.tsx`, `HolidaysScreen.test.tsx`.

### Task 3: Mindmap và Notes

Nút thanh công cụ, rãnh Mở đến, hộp thoại đã đổi dáng theo `Button`, `ToolbarButton` ở đợt 1. Chỉ soát trên trình
duyệt, sửa chỗ còn dạng cũ nếu thấy.

## Kiểm chứng

`npx tsc --noEmit -p .`, `npm test`, `npm run build`; xem trình duyệt ở 1280×800, bốn theme.
