import { addDays } from '../../../shared/lib/dates';
import { parentTypeOf, type Computed, type Item, type Items, type Status } from './types';

export type Tree = {
  byId: Record<string, Computed>;
  rootIds: string[];
};

/** Dựng cây và cộng dồn ngày, trạng thái, tiến độ từ cấp con trực tiếp lên cấp trên. */
export function buildTree(items: Items): Tree {
  const byId: Record<string, Computed> = {};
  for (const item of Object.values(items)) {
    byId[item.id] = { ...item, childIds: [], doneLeaves: 0, totalLeaves: 0 };
  }
  const rootIds: string[] = [];
  for (const node of Object.values(byId)) {
    if (node.parentId) byId[node.parentId]?.childIds.push(node.id);
    else rootIds.push(node.id);
  }

  const visit = (id: string) => {
    const node = byId[id];
    if (node.childIds.length === 0) {
      node.totalLeaves = 1;
      node.doneLeaves = node.status === 'done' ? 1 : 0;
      return;
    }
    node.childIds.forEach(visit);
    const children = node.childIds.map((c) => byId[c]);
    // Chuỗi YYYY-MM-DD so sánh theo thứ tự từ điển là đúng thứ tự thời gian.
    node.start = children.reduce((min, c) => (c.start < min ? c.start : min), children[0].start);
    node.end = children.reduce((max, c) => (c.end > max ? c.end : max), children[0].end);
    node.status = rollupStatus(children.map((c) => c.status));
    node.doneLeaves = children.reduce((sum, c) => sum + c.doneLeaves, 0);
    node.totalLeaves = children.reduce((sum, c) => sum + c.totalLeaves, 0);
  };
  rootIds.forEach(visit);
  return { byId, rootIds };
}

function rollupStatus(statuses: Status[]): Status {
  if (statuses.every((s) => s === 'done')) return 'done';
  if (statuses.every((s) => s === 'todo')) return 'todo';
  return 'in_progress';
}

/** id và toàn bộ con cháu, theo thứ tự duyệt cây. */
export function subtreeIds(tree: Tree, id: string): string[] {
  return [id, ...tree.byId[id].childIds.flatMap((c) => subtreeIds(tree, c))];
}

/** Đường dẫn từ gốc tới mục (gồm cả chính nó). */
export function pathTo(items: Items, id: string): Item[] {
  const path: Item[] = [];
  for (let cur: Item | undefined = items[id]; cur; cur = cur.parentId ? items[cur.parentId] : undefined) {
    path.unshift(cur);
  }
  return path;
}

/** Dời mục cùng toàn bộ con cháu đi một số ngày. */
export function shiftSubtree(items: Items, id: string, days: number): Items {
  if (!days || !items[id]) return items;
  const next = { ...items };
  for (const child of subtreeIds(buildTree(items), id)) {
    const it = next[child];
    next[child] = { ...it, start: addDays(it.start, days), end: addDays(it.end, days) };
  }
  return next;
}

/** Đặt ngày cho mục không có con. Mục có con không đặt trực tiếp được. */
export function setLeafDates(items: Items, id: string, start: string, end: string): Items {
  const it = items[id];
  if (!it || !start || !end || start > end) return items;
  if (Object.values(items).some((c) => c.parentId === id)) return items;
  return { ...items, [id]: { ...it, start, end } };
}

export function canMove(items: Items, id: string, newParentId: string): boolean {
  const it = items[id];
  const parent = items[newParentId];
  return !!it && !!parent && it.parentId !== newParentId && parentTypeOf(it.type) === parent.type;
}

/** Chuyển mục sang cha khác đúng cấp. */
export function moveItem(items: Items, id: string, newParentId: string): Items {
  if (!canMove(items, id, newParentId)) return items;
  const next = { ...items };
  const oldParentId = items[id].parentId!;
  // Cha cũ nếu mất con cuối cùng thì vẫn giữ ngày và trạng thái đã cộng dồn.
  const { start, end, status } = buildTree(items).byId[oldParentId];
  next[oldParentId] = { ...next[oldParentId], start, end, status };
  // Xóa rồi thêm lại để mục nằm cuối danh sách con của cha mới.
  delete next[id];
  next[id] = { ...items[id], parentId: newParentId };
  return next;
}
