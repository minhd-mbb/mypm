// @ts-expect-error Phần giao diện không nạp kiểu của Node; test này chạy trên Node.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css: string = readFileSync('src/shared/styles/tokens.css', 'utf8');

/** Các biến `--color-*`, `--ui-*` khai báo trong khối có đúng selector này. */
function block(selector: string): Record<string, string> {
  const start = css.indexOf(`\n${selector} {`);
  if (start < 0) throw new Error(`Thiếu khối ${selector}`);
  const body = css.slice(start, css.indexOf('\n}', start));
  return Object.fromEntries([...body.matchAll(/(--(?:color|ui)-[\w-]+):\s*(#[0-9a-f]{6})\b/g)].map((m) => [m[1], m[2]]));
}

function contrast(a: string, b: string) {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const themes = {
  tokyo: { ...block(':root'), ...block(':root.dark'), ...block(":root[data-theme='tokyo']") },
  grey: { ...block(':root'), ...block(":root[data-theme='grey']") },
};

const PAIRS: [string, string][] = [
  ...['primary', 'body', 'secondary', 'muted', 'link'].flatMap((text) =>
    ['page', 'surface', 'bar', 'hover'].map((bg): [string, string] => [`--color-text-${text}`, `--color-bg-${bg}`]),
  ),
  ['--color-text-selected', '--color-bg-selected'],
  ['--color-text-inverse', '--color-bg-primary'],
  ['--color-text-inverse', '--color-bg-danger'],
  ['--color-text-inverse', '--color-bg-neutral'],
  ...['todo', 'progress', 'done', 'cancelled', 'pending', 'warning', 'error'].map((s): [string, string] => [
    `--color-status-${s}-text`,
    `--color-status-${s}-bg`,
  ]),
  ['--color-flag-urgent-text', '--color-flag-urgent-bg'],
];

describe.each(Object.entries(themes))('tương phản của theme %s', (name, v) => {
  it('chữ trên nền đạt 4,5:1', () => {
    const low = PAIRS.filter(([t, b]) => contrast(v[t], v[b]) < 4.5).map(([t, b]) => `${t} / ${b}`);
    expect(low).toEqual([]);
  });

  // Màn hình dùng thẳng slate-500 làm chữ phụ trên nền bảng.
  it('nền vùng gõ note khác nền xung quanh, chữ trên đó đạt 4,5:1', () => {
    const editor = v['--color-bg-editor'];
    expect(editor).toBeDefined();
    for (const around of ['--color-bg-page', '--color-bg-surface', '--color-bg-bar', '--color-bg-hover']) expect(editor).not.toBe(v[around]);
    for (const text of ['--color-text-primary', '--color-text-secondary', '--color-text-link']) {
      expect(contrast(v[text], editor), text).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('chữ phụ slate-500 đọc được trên nền bảng', () => {
    const surface = name === 'grey' ? v['--color-white'] : v['--color-slate-900'];
    expect(contrast(v['--color-slate-500'], surface)).toBeGreaterThanOrEqual(4.5);
  });
});

// Viền màu của node Free mindmap phải thấy được trên nền bảng ở mọi theme.
describe.each(Object.entries({ light: block(':root'), dark: { ...block(':root'), ...block(':root.dark') }, ...themes }))(
  'màu node của theme %s',
  (_, v) => {
    it('viền đạt 3:1 trên nền bảng', () => {
      const low = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'].filter(
        (color) => contrast(v[`--color-mind-${color}-border`], v['--color-bg-surface']) < 3,
      );
      expect(low).toEqual([]);
    });
  },
);

describe('token mới', () => {
  it.each([':root', ':root.dark', ":root[data-theme='tokyo']", ":root[data-theme='grey']"])('%s tự khai viền khi trỏ', (selector) => {
    expect(block(selector)['--ui-field-border-hover']).toBeDefined();
  });

  it('index.css có bốn lớp bổ sung, nối với token sẵn có', () => {
    const styles: string = readFileSync('src/shared/styles/index.css', 'utf8');
    for (const name of ['.ui-field', '.ui-focus-ring', '.ui-reading-content', '.ui-truncate']) expect(styles).toContain(`${name} `.trim());
    expect(styles).toMatch(/--ui-field-border:\s*var\(--color-border-input\)/);
    expect(styles).toMatch(/--ui-focus-ring:\s*var\(--color-border-focus\)/);
    expect(styles).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.ui-field/);
  });
});

const all = { light: block(':root'), dark: { ...block(':root'), ...block(':root.dark') }, ...themes };

describe.each(Object.entries(all))('theme %s', (_, v) => {
  // Chữ chỉ thị T, P, D, C, H ở Danh sách dùng màu viền làm màu chữ.
  it('chữ chỉ thị trạng thái đạt 4,5:1 trên nền bảng', () => {
    const low = ['todo', 'progress', 'done', 'cancelled', 'pending'].filter(
      (s) => contrast(v[`--color-status-${s}-border`], v['--color-bg-surface']) < 4.5,
    );
    expect(low).toEqual([]);
  });

  // WCAG 1.4.11: nhận ra ô nhập nhờ viền của nó.
  it('viền ô nhập đạt 3:1 trên mọi nền có ô nhập', () => {
    const border = v['--color-border-input'];
    expect(border).toBeDefined();
    const low = ['page', 'surface', 'bar'].filter((bg) => contrast(border, v[`--color-bg-${bg}`]) < 3);
    expect(low).toEqual([]);
  });

  // `.ui-field` đổi màu viền khi trỏ vào: phải khác viền thường mà vẫn đủ rõ.
  it('viền ô nhập khi trỏ vào khác viền thường và đạt 3:1', () => {
    const hover = v['--ui-field-border-hover'];
    expect(hover).toBeDefined();
    expect(hover).not.toBe(v['--color-border-input']);
    const low = ['page', 'surface', 'bar'].filter((bg) => contrast(hover, v[`--color-bg-${bg}`]) < 3);
    expect(low).toEqual([]);
  });
});
