// @ts-expect-error Phần giao diện không nạp kiểu của Node; test này chạy trên Node.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Đọc thẳng file: Vitest không nạp nội dung CSS, kể cả với `?raw`.
const css = readFileSync('src/shared/styles/index.css', 'utf8');

describe('chuyển động của float message', () => {
  it('trượt vào từ mép phải và ra về mép phải', () => {
    expect(css).toMatch(/\.float-message\s*\{[^}]*--float-from:\s*translateX\(calc\(100% \+ 2rem\)\)/);
    expect(css).toMatch(/\.float-message\[data-state='open'\]\s*\{\s*animation: float-in /);
    expect(css).toMatch(/\.float-message\[data-state='closed'\]\s*\{\s*animation: float-out /);
  });

  // Chủ dự án chốt 2026-12-12: máy tắt hiệu ứng động vẫn thấy thông báo trượt.
  it('không bị tắt khi máy bật giảm chuyển động', () => {
    expect(css).not.toMatch(/prefers-reduced-motion[^{]*\{\s*\.float-message/);
  });
});
