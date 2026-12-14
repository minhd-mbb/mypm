import { ranksOf } from './tree';
import type { Items } from './types';
import { placeAmong } from '../../../shared/lib/order';

export { columnDrop, dropSlot, placeAmong, sameList } from '../../../shared/lib/order';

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

/** Dời `id` một chỗ giữa các mục đang hiện. Không dời được thì trả đúng `full`. */
export function stepAmong(full: readonly string[], visible: readonly string[], id: string, delta: -1 | 1): readonly string[] {
  const at = visible.indexOf(id);
  const to = at + delta;
  if (at < 0 || to < 0 || to >= visible.length) return full;
  return placeAmong(full, visible, id, delta < 0 ? visible[to] : (visible[to + 1] ?? null));
}
