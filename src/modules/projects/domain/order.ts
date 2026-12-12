import { ranksOf } from './tree';
import type { Items } from './types';

/**
 * Đặt các mục cùng cha theo thứ tự `ids`: chia lại chính các giá trị rank đang có của chúng, nên không đụng mục khác
 * (kể cả mục người này không thấy). Rank trùng nhau thì nới lên cho đủ phân biệt.
 */
export function rankItems(items: Items, ids: readonly string[]): Items {
  const ranks = ranksOf(items);
  const values = ids.map((id) => ranks.get(id)!).sort((a, b) => a - b);
  for (let i = 1; i < values.length; i++) if (values[i] <= values[i - 1]) values[i] = values[i - 1] + 1;
  const next = { ...items };
  ids.forEach((id, i) => {
    if (next[id].rank !== values[i]) next[id] = { ...next[id], rank: values[i] };
  });
  return next;
}

/**
 * Danh sách đầy đủ sau khi đặt `id` trước `beforeId`; `beforeId` là `null` thì ngay sau mục đang thấy cuối cùng.
 * `visible` là các mục đang hiện (còn lại bị lọc ẩn) theo thứ tự của `full`.
 */
export function placeAmong(
  full: readonly string[],
  visible: readonly string[],
  id: string,
  beforeId: string | null,
): string[] {
  const rest = full.filter((other) => other !== id);
  if (beforeId === id) return [...full];
  let at: number;
  if (beforeId !== null) {
    at = rest.indexOf(beforeId);
    if (at < 0) return [...full];
  } else {
    const last = visible.filter((other) => other !== id).at(-1);
    at = last === undefined ? rest.length : rest.indexOf(last) + 1;
  }
  return [...rest.slice(0, at), id, ...rest.slice(at)];
}

/** Dời `id` một chỗ giữa các mục đang hiện. Không dời được thì trả đúng `full`. */
export function stepAmong(full: readonly string[], visible: readonly string[], id: string, delta: -1 | 1): readonly string[] {
  const at = visible.indexOf(id);
  const to = at + delta;
  if (at < 0 || to < 0 || to >= visible.length) return full;
  return placeAmong(full, visible, id, delta < 0 ? visible[to] : (visible[to + 1] ?? null));
}

/** Mã của mục đứng ngay sau chỗ thả, hoặc `null` khi thả sau tất cả. `centers`: các mục cùng cha (trừ mục đang kéo). */
export function dropSlot(centers: readonly { id: string; y: number }[], pointerY: number): string | null {
  return centers.find((entry) => entry.y > pointerY)?.id ?? null;
}

/**
 * Thả node trên Mindmap không trúng cha nào: node còn nằm trong cột của mình (lệch ngang dưới nửa bề rộng) thì
 * vị trí dọc quyết định chỗ đứng như `dropSlot`; lệch ra ngoài thì `undefined`, không đổi thứ tự.
 */
export function columnDrop(
  centers: readonly { id: string; y: number }[],
  draggedY: number,
  offsetX: number,
  columnWidth: number,
): string | null | undefined {
  return Math.abs(offsetX) < columnWidth / 2 ? dropSlot(centers, draggedY) : undefined;
}

export const sameList = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i]);
