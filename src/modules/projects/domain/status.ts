import { storeProgress, withStatus } from './progress';
import { buildTree, subtreeIds } from './tree';
import { isClosed, type Item, type Items, type ParentStatus } from './types';

/** Giá trị bị đổi trạng thái ghi đè, đủ để hoàn tác. */
export type StatusSnapshot = Record<string, Pick<Item, 'status' | 'progress'>>;

export interface SubtreeStatusResult {
  items: Items;
  /** Trạng thái và % lưu trước đó của những mục bị ghi đè, dùng để hoàn tác. */
  previous: StatusSnapshot;
  /** Số mục có trạng thái hiển thị sẽ khác đi, và trong đó số mục đang Done. */
  changed: number;
  changedDone: number;
}

/** Đặt To Do hoặc Cancelled cho mục và mọi cấp dưới. */
export function setSubtreeStatus(items: Items, id: string, status: ParentStatus): SubtreeStatusResult {
  const result: SubtreeStatusResult = { items, previous: {}, changed: 0, changedDone: 0 };
  if (!items[id]) return result;
  const tree = buildTree(items);
  const next = { ...items };
  for (const childId of subtreeIds(tree, id)) {
    const shown = tree.byId[childId].status;
    if (shown !== status) {
      result.changed++;
      if (shown === 'done') result.changedDone++;
    }
    if (next[childId].status === status) continue;
    const { status: old, progress = 0 } = next[childId];
    result.previous[childId] = { status: old, progress };
    // % của mục cha tính từ cấp con nên không ghi.
    const isParent = tree.byId[childId].childIds.length > 0;
    next[childId] = isParent ? { ...next[childId], status } : withStatus(next[childId], status);
  }
  return { ...result, items: next };
}

export function restoreStatuses(items: Items, previous: StatusSnapshot): Items {
  const next = { ...items };
  for (const [id, { status, progress = 0 }] of Object.entries(previous)) {
    if (next[id]) next[id] = storeProgress({ ...next[id], status }, progress);
  }
  return next;
}

/**
 * Bật: mục và mọi cấp dưới chưa Done, chưa Cancelled.
 * Tắt: xóa mọi cờ trong nhánh, kể cả cờ đang ẩn.
 */
export function setUrgent(items: Items, id: string, urgent: boolean): Items {
  if (!items[id]) return items;
  const tree = buildTree(items);
  // Bật trên mục đã đóng không có tác dụng.
  if (urgent && isClosed(tree.byId[id].status)) return items;
  const next = { ...items };
  for (const childId of subtreeIds(tree, id)) {
    if (!urgent) {
      const { urgent: _removed, ...rest } = next[childId];
      next[childId] = rest;
    } else if (!isClosed(tree.byId[childId].status)) {
      next[childId] = { ...next[childId], urgent: true };
    }
  }
  return next;
}
