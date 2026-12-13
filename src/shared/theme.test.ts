import { beforeEach, describe, expect, it } from 'vitest';
import { nextTheme, THEMES, useTheme } from './theme';

/** Nạp lại store từ dữ liệu đã lưu. */
async function load(state: unknown) {
  useTheme.setState({ theme: 'light' });
  localStorage.setItem('mypm-ui', JSON.stringify({ state, version: 0 }));
  await useTheme.persist.rehydrate();
  return useTheme.getState().theme;
}

describe('theme', () => {
  beforeEach(() => localStorage.clear());

  it('xoay vòng Sáng, Tối, Pastel Brown, Grey Paper', () => {
    expect(THEMES.map((t) => t.label)).toEqual(['Sáng', 'Tối', 'Pastel Brown', 'Grey Paper']);
    expect(THEMES.map((t) => nextTheme(t.id))).toEqual(['dark', 'tokyo', 'grey', 'light']);
    expect(THEMES.filter((t) => t.dark).map((t) => t.id)).toEqual(['dark', 'tokyo']);
  });

  it('giữ lựa chọn sáng tối đã lưu trước đây', async () => {
    expect(await load({ dark: true })).toBe('dark');
    expect(await load({ dark: false })).toBe('light');
    expect(await load({ theme: 'grey' })).toBe('grey');
  });

  it('bỏ qua giá trị lạ', async () => {
    expect(await load({ theme: 'neon' })).toBe('light');
    expect(await load(null)).toBe('light');
  });
});
