import { rankItems } from '../modules/projects/domain/order';
import { buildTree } from '../modules/projects/domain/tree';
import { useData } from '../modules/projects/store/data';

/** Đặt rank theo ngày bắt đầu (hòa thì theo thứ tự tạo), cho test cần thứ tự khác thứ tự tạo. */
export function rankByStart() {
  let items = useData.getState().items;
  const tree = buildTree(items);
  for (const ids of [tree.rootIds, ...Object.values(tree.byId).map((node) => node.childIds)]) {
    const sorted = [...ids].sort((a, b) => (tree.byId[a].start ?? '').localeCompare(tree.byId[b].start ?? ''));
    items = rankItems(items, sorted);
  }
  useData.setState({ items });
}

/** Thứ tự đang hiện của các mục con (`''`: Space). */
export function orderOf(parentId: string): string[] {
  const tree = buildTree(useData.getState().items);
  return parentId ? tree.byId[parentId].childIds : tree.rootIds;
}
