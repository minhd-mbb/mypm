/** Thêm và xóa mục. ID, key của mục mới do API cấp. */
import { buildTree, keepRollup, subtreeIds } from './tree';
import { depthOf, TYPES, type Item, type Items, type ItemType } from './types';

/** Cấp ngay dưới; Subtask không có cấp dưới. */
export const childTypeOf = (type: ItemType): ItemType | null => TYPES[depthOf(type) + 1] ?? null;

export const isLastSpace = (items: Items, id: string): boolean =>
  items[id]?.type === 'space' && Object.values(items).filter((item) => item.type === 'space').length === 1;

/** Ghi số lớn nhất đã cấp vào cha, để số đó không bị cấp lại. */
const keepNo = (parent: Item, no: number | undefined): Item =>
  no !== undefined && no > (parent.lastChildNo ?? 0) ? { ...parent, lastChildNo: no } : parent;

/** Xóa mục cùng toàn bộ cấp dưới. */
export function removeSubtree(items: Items, id: string): Items {
  const target = items[id];
  if (!target) return items;
  const tree = buildTree(items);
  const next = { ...items };
  for (const gone of subtreeIds(tree, id)) delete next[gone];
  // Mục trước đã xóa thì mục sau được tự do (database cũng tự đặt `null`).
  for (const item of Object.values(next)) {
    if (item.predecessorId && items[item.predecessorId] && !next[item.predecessorId]) {
      const { predecessorId: _gone, ...rest } = item;
      next[item.id] = rest;
    }
  }

  const parentId = target.parentId;
  if (!parentId || !next[parentId]) return next;
  let parent = keepNo(next[parentId], target.no);
  // Cha mất con cuối cùng thì giữ lại ngày, trạng thái và % đã tính (BR-08).
  if (tree.byId[parentId].childIds.length === 1) parent = keepRollup(parent, tree.byId[parentId]);
  next[parentId] = parent;
  return next;
}

/** Thêm mục API vừa tạo vào cuối các mục cùng cấp. */
export function addItem(items: Items, item: Item): Items {
  const next = { ...items, [item.id]: item };
  if (item.parentId && next[item.parentId]) next[item.parentId] = keepNo(next[item.parentId], item.no);
  return next;
}
