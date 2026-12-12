/** Khóa phạm vi: các màn hình chỉ hiện từ node đã khóa trở xuống. Chỉ lọc hiển thị, không phải phân quyền. */
import { pathTo, subtreeIds, type Tree } from './tree';
import type { Items, ItemType } from './types';

/** Các cấp có trên cây thư mục. */
const LOCKABLE: ReadonlySet<ItemType> = new Set(['space', 'project', 'epic']);

export function validLock(items: Items, id: string | null): string | null {
  return id !== null && Object.hasOwn(items, id) && LOCKABLE.has(items[id].type) ? id : null;
}

/** Phạm vi được xem: `wanted` nếu có thật và nằm trong vùng khóa, không thì về node khóa (không khóa: tất cả). */
export function clampScope(items: Items, lockId: string | null, wanted: string | null): string | null {
  if (wanted === null || !Object.hasOwn(items, wanted)) return lockId;
  if (lockId !== null && !pathTo(items, wanted).some((item) => item.id === lockId)) return lockId;
  return wanted;
}

/** Cây chỉ gồm nhánh của node khóa. Gốc bỏ liên kết cha, để việc đổi thứ tự không động tới cấp trên. */
export function lockTree(tree: Tree, lockId: string | null): Tree {
  if (lockId === null || !Object.hasOwn(tree.byId, lockId)) return tree;
  const byId = Object.fromEntries(subtreeIds(tree, lockId).map((id) => [id, tree.byId[id]]));
  byId[lockId] = { ...byId[lockId], parentId: null };
  return { byId, rootIds: [lockId] };
}
