// @ts-expect-error Phần giao diện không nạp kiểu của Node; test này chạy trên Node.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const files: string[] = (readdirSync('src', { recursive: true }) as string[])
  .map((path) => `src/${path.split('\\').join('/')}`)
  .filter((path) => /\.(tsx|ts|css)$/.test(path) && !/\.test\./.test(path));
const containing = (pattern: RegExp) => files.filter((path) => pattern.test(readFileSync(path, 'utf8') as string));

describe('quy tắc giao diện', () => {
  it('không có chữ dưới 11px (UI-DESIGN mục 3)', () => {
    expect(files.length).toBeGreaterThan(100);
    expect(containing(/text-\[(?:[0-9]|10)px\]/)).toEqual([]);
  });

  // Nền, viền, chữ trung tính đi qua token để cả 4 theme cùng đúng.
  it('không dùng thẳng nền trắng hay thang slate của Tailwind', () => {
    expect(containing(/(?<![-\w])(?:bg-white(?![/\w-])|(?:bg|text|border|divide|ring)-slate-\d)/)).toEqual([]);
  });

  // Gợi ý dùng `Tooltip` (bàn phím cũng thấy). Còn lại `title` cho chữ bị cắt: hiện đầy đủ tên, đường dẫn.
  it('không dùng thuộc tính title để gợi ý', () => {
    const native = /<(?:button|Button|span|a|div|label|Link)\b(?:[^<>]|=>)*?\stitle=(?!\{(?:name|node\.name|child\.name|entry\.path|hint \?\? node\.name)\})/;
    expect(containing(native)).toEqual([]);
  });

  it('ô nhập lấy màu viền từ token', () => {
    const css = readFileSync('src/shared/styles/index.css', 'utf8') as string;
    expect(css).toMatch(/\.field \{\s*@apply [^;]*\bborder-input\b/);
    expect(css).not.toMatch(/\.field \{[^}]*(?:indigo|slate|\/20)/);
  });
});

/** Số dòng khớp trong từng file còn khớp. */
const lines = (pattern: RegExp) =>
  Object.fromEntries(
    containing(pattern).map((path) => [
      path,
      (readFileSync(path, 'utf8') as string).split('\n').filter((line) => pattern.test(line)).length,
    ]),
  );

describe('dáng nút và chữ hoa', () => {
  // Còn tròn: hình không phải nút lệnh (avatar, chấm màu, tay nắm, dấu nhánh, tiến độ, số đếm, mốc).
  it('nút không còn dạng viên thuốc', () => {
    expect(lines(/rounded-full|9999px/)).toEqual({
      'src/app/auth/UserMenu.tsx': 2,
      'src/modules/notes/components/diagram/DiagramBlock.tsx': 1,
      'src/modules/notes/components/diagram/LineNode.tsx': 1,
      'src/modules/notes/components/diagram/ObjectActions.tsx': 1,
      'src/modules/projects/views/CalendarView.tsx': 1,
      'src/modules/projects/views/GanttView.tsx': 1,
      'src/modules/projects/views/ListView.tsx': 2,
      'src/modules/reports/components/CheckInGrid.tsx': 1,
      'src/shared/ui/ColorSwatches.tsx': 2,
      'src/shared/ui/TreeGuides.tsx': 1,
    });
  });

  // Viết hoa bằng CSS: chỉ tiêu đề cột, badge cấp, ô mã.
  it('chữ IN HOA chỉ ở tiêu đề cột, badge cấp và ô mã', () => {
    expect(lines(/\buppercase\b/)).toEqual({
      'src/app/auth/LoginPage.tsx': 1,
      'src/modules/projects/components/CheckInHistory.tsx': 1,
      'src/modules/projects/components/common.tsx': 1,
      'src/modules/projects/components/CreatePanel.tsx': 1,
      'src/modules/projects/components/RecurringWeek.tsx': 1,
      'src/modules/projects/views/CalendarView.tsx': 1,
      'src/modules/projects/views/ListView.tsx': 2,
      'src/modules/projects/views/SheetView.tsx': 2,
      'src/modules/projects/views/TodayView.tsx': 1,
      'src/modules/reports/views/DueReportView.tsx': 1,
      'src/modules/settings/views/HolidaysPage.tsx': 1,
      'src/modules/settings/views/UserList.tsx': 1,
      'src/modules/reports/components/CheckInGrid.tsx': 4,
      'src/shared/styles/index.css': 1,
    });
  });
});
