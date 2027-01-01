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
