import type { Tree } from './tree';
import type { Computed } from './types';

/** Khóa của danh sách Space (mục không có cha). */
export const ROOT_KEY = '';

/** Thứ tự tự xếp: mã cha → mã các mục con theo thứ tự. Cha không có khóa thì xếp theo ngày. */
export type ChildOrder = Record<string, string[]>;

/** Theo ngày bắt đầu tăng dần; hòa thì giữ thứ tự đang có. */
function byStart(tree: Tree, ids: readonly string[]): string[] {
  return ids
    .map((id, index) => ({ id, index, start: tree.byId[id].start }))
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.index - b.index))
    .map((entry) => entry.id);
}

/** Mã trong danh sách đã lưu mà còn là con (bỏ mã lạ, trùng), rồi các mục còn lại theo ngày. */
function arrange(tree: Tree, ids: readonly string[], saved: readonly string[] | undefined): string[] {
  const byDate = byStart(tree, ids);
  if (!saved) return byDate;
  const present = new Set(ids);
  const listed = [...new Set(saved)].filter((id) => present.has(id));
  const listedSet = new Set(listed);
  return [...listed, ...byDate.filter((id) => !listedSet.has(id))];
}

const savedOf = (order: ChildOrder, key: string) =>
  Object.hasOwn(order, key) && Array.isArray(order[key]) ? order[key] : undefined;

/** Bản sao của cây với mọi danh sách con đã sắp: theo thứ tự đã lưu, nếu không thì theo ngày bắt đầu. */
export function orderTree(tree: Tree, order: ChildOrder): Tree {
  const byId: Record<string, Computed> = {};
  for (const node of Object.values(tree.byId)) {
    byId[node.id] = { ...node, childIds: arrange(tree, node.childIds, savedOf(order, node.id)) };
  }
  return { byId, rootIds: arrange(tree, tree.rootIds, savedOf(order, ROOT_KEY)) };
}

/** Thứ tự đầy đủ đang có của mọi cha; dùng để giữ nguyên thứ tự trong lúc kéo thanh Gantt. */
export function snapshotOrder(tree: Tree): ChildOrder {
  const order: ChildOrder = { [ROOT_KEY]: [...tree.rootIds] };
  for (const node of Object.values(tree.byId)) order[node.id] = [...node.childIds];
  return order;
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
