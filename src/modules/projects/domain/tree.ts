import { addDays, diffDays, duration } from '../../../shared/lib/dates';
import { nextChildNo } from './identity';
import { leafProgress, storeProgress } from './progress';
import { isClosed, parentTypeOf, type Computed, type Item, type Items, type Status } from './types';

export type Tree = {
  byId: Record<string, Computed>;
  rootIds: string[];
};

/** Dựng cây và cộng dồn ngày, trạng thái, tiến độ từ cấp con trực tiếp lên cấp trên. */
export function buildTree(items: Items): Tree {
  const byId: Record<string, Computed> = {};
  for (const item of Object.values(items)) {
    byId[item.id] = {
      ...item,
      childIds: [],
      doneLeaves: 0,
      totalLeaves: 0,
      doneWork: 0,
      totalWork: 0,
      urgentShown: false,
      urgentCount: 0,
    };
  }
  const rootIds: string[] = [];
  for (const node of Object.values(byId)) {
    if (node.parentId) byId[node.parentId]?.childIds.push(node.id);
    else rootIds.push(node.id);
  }

  const visit = (id: string) => {
    const node = byId[id];
    if (node.childIds.length === 0) {
      node.totalLeaves = node.status === 'cancelled' ? 0 : 1;
      node.doneLeaves = node.status === 'done' ? 1 : 0;
      node.totalWork = node.status === 'cancelled' ? 0 : duration(node.start, node.end);
      node.doneWork = leafProgress(node) * node.totalWork;
    } else {
      node.childIds.forEach(visit);
      const children = node.childIds.map((c) => byId[c]);
      const active = children.filter((c) => c.status !== 'cancelled');
      // Mọi con đều Cancelled thì ngày vẫn tính từ tất cả con.
      const dated = active.length ? active : children;
      // Chuỗi YYYY-MM-DD so sánh theo thứ tự từ điển là đúng thứ tự thời gian.
      node.start = dated.reduce((min, c) => (c.start < min ? c.start : min), dated[0].start);
      node.end = dated.reduce((max, c) => (c.end > max ? c.end : max), dated[0].end);
      node.status = rollupStatus(active.map((c) => c.status));
      node.doneLeaves = children.reduce((sum, c) => sum + c.doneLeaves, 0);
      node.totalLeaves = children.reduce((sum, c) => sum + c.totalLeaves, 0);
      // Nhánh Cancelled không tính.
      node.doneWork = active.reduce((sum, c) => sum + c.doneWork, 0);
      node.totalWork = active.reduce((sum, c) => sum + c.totalWork, 0);
      node.urgentCount = children.reduce((sum, c) => sum + c.urgentCount + (c.urgentShown ? 1 : 0), 0);
    }
    node.urgentShown = node.urgent === true && !isClosed(node.status);
  };
  rootIds.forEach(visit);
  return { byId, rootIds };
}

/** Trạng thái của cha, tính từ các con không bị Cancelled. */
function rollupStatus(active: Status[]): Status {
  if (active.length === 0) return 'cancelled';
  return active.every((s) => s === active[0]) ? active[0] : 'in_progress';
}

/**
 * Phần trăm hoàn thành. Mục cha: trung bình theo số ngày, còn việc thì tối đa 99, đã làm thì tối thiểu 1;
 * null khi không còn mục nào để tính.
 */
export function progressPercent(node: Computed): number | null {
  if (node.childIds.length === 0) return leafProgress(node);
  if (node.totalWork === 0) return null;
  if (node.doneWork === 0) return 0;
  if (node.doneWork === node.totalWork * 100) return 100;
  return Math.min(Math.max(Math.round(node.doneWork / node.totalWork), 1), 99);
}

/** Ghi giá trị đã cộng dồn vào mục sắp không còn con, để nó giữ nguyên số đó. */
export function keepRollup(item: Item, computed: Computed): Item {
  const { start, end, status } = computed;
  const same = start === item.start && end === item.end && status === item.status;
  const kept = same ? item : { ...item, start, end, status };
  // Không còn gì để tính thì về 0, không để lộ số cũ đang lưu.
  return storeProgress(kept, progressPercent(computed) ?? 0);
}

/** Ngày sớm nhất và muộn nhất của mọi mục trong các nhánh, gồm cả mục Cancelled. */
export function timeSpan(tree: Tree, rootIds: string[]): { first: string; last: string } | null {
  const nodes = rootIds.flatMap((id) => subtreeIds(tree, id)).map((id) => tree.byId[id]);
  if (nodes.length === 0) return null;
  return {
    first: nodes.reduce((min, n) => (n.start < min ? n.start : min), nodes[0].start),
    last: nodes.reduce((max, n) => (n.end > max ? n.end : max), nodes[0].end),
  };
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

/** Số ngày nhiều nhất nhập được cho một mục. */
export const MAX_DURATION = 3650;

/** Mục cuối nhánh đang tham gia tính ngày của `id`: bỏ cấp con Cancelled, trừ khi mọi con đều Cancelled. */
function datingLeaves(tree: Tree, id: string): Computed[] {
  const node = tree.byId[id];
  if (node.childIds.length === 0) return [node];
  const active = node.childIds.filter((c) => tree.byId[c].status !== 'cancelled');
  return (active.length ? active : node.childIds).flatMap((c) => datingLeaves(tree, c));
}

/**
 * Đặt khoảng ngày mới cho mục cha: hai mốc của từng mục cuối nhánh co giãn theo tỷ lệ số ngày, làm
 * tròn tới ngày. Mục chạm đầu hoặc cuối cha vẫn chạm, nên cha đúng bằng khoảng mới.
 */
export function resizeSubtree(items: Items, id: string, start: string, end: string): Items {
  if (!items[id] || !start || !end || start > end) return items;
  const tree = buildTree(items);
  const node = tree.byId[id];
  if (node.childIds.length === 0 || (node.start === start && node.end === end)) return items;
  const before = duration(node.start, node.end);
  const after = duration(start, end);
  // Nhân trước chia sau để nửa ngày không bị lệch do số thực.
  const scale = (offset: number) => Math.round((offset * after) / before);
  const next = { ...items };
  for (const leaf of datingLeaves(tree, id)) {
    const offset = diffDays(node.start, leaf.start);
    const from = Math.min(Math.max(scale(offset), 0), after - 1);
    // Mốc cuối không tính vào khoảng; mỗi mục còn ít nhất một ngày.
    const to = Math.min(Math.max(scale(offset + duration(leaf.start, leaf.end)), from + 1), after);
    const dates = { start: addDays(start, from), end: addDays(start, to - 1) };
    const item = next[leaf.id];
    if (item.start !== dates.start || item.end !== dates.end) next[leaf.id] = { ...item, ...dates };
  }
  return next;
}

const hasChildren = (items: Items, id: string) => Object.values(items).some((c) => c.parentId === id);

/** Đổi ngày của một mục bất kỳ: mục cuối nhánh đặt thẳng, mục cha co giãn cấp dưới. */
export function setRange(items: Items, id: string, start: string, end: string): Items {
  return hasChildren(items, id) ? resizeSubtree(items, id, start, end) : setLeafDates(items, id, start, end);
}

/** Đổi ngày bắt đầu, giữ ngày kết thúc. Bắt đầu muộn hơn kết thúc: cha dời cả nhánh, mục lá còn một ngày. */
export function changeStart(items: Items, id: string, start: string): Items {
  if (!items[id] || !start) return items;
  const node = buildTree(items).byId[id];
  if (start <= node.end) return setRange(items, id, start, node.end);
  return node.childIds.length
    ? shiftSubtree(items, id, diffDays(node.start, start))
    : setLeafDates(items, id, start, start);
}

/** Đổi số ngày, giữ ngày bắt đầu. */
export function changeDuration(items: Items, id: string, days: number): Items {
  if (!items[id] || !Number.isInteger(days) || days < 1 || days > MAX_DURATION) return items;
  const { start } = buildTree(items).byId[id];
  return setRange(items, id, start, addDays(start, days - 1));
}

/** Trả ngày của các mục về giá trị đã ghi lại. */
export function restoreDates(items: Items, previous: Record<string, Pick<Item, 'start' | 'end'>>): Items {
  const next = { ...items };
  for (const [id, { start, end }] of Object.entries(previous)) {
    if (next[id]) next[id] = { ...next[id], start, end };
  }
  return next;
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
  const before = buildTree(items).byId[oldParentId];
  // Còn con khác thì % tính từ con, không cần ghi.
  next[oldParentId] =
    before.childIds.length === 1
      ? keepRollup(next[oldParentId], before)
      : { ...next[oldParentId], start: before.start, end: before.end, status: before.status };
  // Xóa rồi thêm lại để mục nằm cuối danh sách con của cha mới.
  delete next[id];
  next[id] = { ...items[id], parentId: newParentId };
  // Đổi cha thì nhận số mới ở cha mới; cấp dưới giữ số riêng nên key đổi theo phần đầu.
  if (items[id].no !== undefined) {
    const no = nextChildNo(items, newParentId);
    next[id] = { ...next[id], no };
    next[newParentId] = { ...next[newParentId], lastChildNo: no };
  }
  return next;
}
