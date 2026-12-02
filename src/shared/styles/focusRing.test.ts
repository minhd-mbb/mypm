import { describe, expect, it } from 'vitest';

/** Mọi tệp nguồn giao diện (trừ test) dưới `src`, đọc nguyên văn. */
const sources = import.meta.glob<string>(['/src/**/*.{tsx,css}', '!/src/**/*.test.*'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('vòng focus', () => {
  const files = Object.entries(sources);

  it('đọc được các tệp nguồn', () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it('không dùng vòng mờ (ring-focus/NN): vòng mờ 40% chỉ đạt khoảng 1,9:1 so với nền, dưới ngưỡng 3:1', () => {
    expect(files.filter(([, text]) => /ring-focus\/\d+/.test(text)).map(([file]) => file)).toEqual([]);
  });

  it('mọi lớp ring-focus đi kèm khe offset để vòng tách khỏi chính điều khiển', () => {
    const lonely = files.filter(([, text]) => /focus-visible:ring-focus/.test(text) && !/focus-visible:ring-offset-surface/.test(text));
    expect(lonely.map(([file]) => file)).toEqual([]);
  });
});
