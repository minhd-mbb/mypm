/** Frosted blur (UI-DESIGN.md mục 3.1): lớp `.frosted` kèm độ đục của lớp nền theo theme. */
import type { CSSProperties } from 'react';

export const DEFAULT_FROST = 30;

/** `true` là mặc định; số được kẹp vào 0–100; không bật thì không thêm gì. */
export function frostProps(frosted: boolean | number | undefined): { className: string; style?: CSSProperties } {
  if (frosted === undefined || frosted === false) return { className: '' };
  const opacity = Number.isFinite(frosted) ? Math.min(100, Math.max(0, frosted as number)) : DEFAULT_FROST;
  return { className: 'frosted', style: { '--frost-opacity': `${opacity}%` } as CSSProperties };
}
