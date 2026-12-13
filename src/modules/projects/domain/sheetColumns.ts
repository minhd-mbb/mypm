/** Độ rộng cột của bảng Excel, tính bằng phần trăm bề rộng bảng nên bảng luôn vừa khung. */
/** TT, Cấp rồi các cột theo `SHEET_FIELDS`. */
export const DEFAULT_WIDTHS: readonly number[] = [4, 6, 19.5, 9, 15, 10, 6, 10.5, 10.5, 5.5, 4];
const MIN_WIDTH = 3;

/** Kéo mép phải cột `index` thêm `delta` phần trăm; cột bên phải bù lại. */
export function resizeColumns(widths: readonly number[], index: number, delta: number): number[] {
  const next = [...widths];
  const moved = Math.max(MIN_WIDTH - next[index], Math.min(delta, next[index + 1] - MIN_WIDTH));
  next[index] += moved;
  next[index + 1] -= moved;
  return next;
}

export const isWidths = (value: unknown): value is number[] =>
  Array.isArray(value) &&
  value.length === DEFAULT_WIDTHS.length &&
  value.every((width) => typeof width === 'number' && Number.isFinite(width) && width > 0 && width <= 100);
