import { addDays, diffDays, duration } from '../../../shared/lib/dates';
import { nextChildNo } from './identity';
import { leafProgress, storeProgress } from './progress';
import { isClosed, parentTypeOf, type Computed, type Item, type Items, type Status } from './types';

export type Tree = {
  byId: Record<string, Computed>;
  rootIds: string[];
};

/** Dựng cây và cộng dồn ngày, trạng thái, tiến độ từ cấp con trực tiếp lên cấp trên. */
/** Rank hiệu lực của mọi mục: rank đã lưu, không có thì vị trí trong `items`. */
export const ranksOf = (items: Items): Map<string, number> =>
  new Map(Object.values(items).map((item, index) => [item.id, item.rank ?? index]));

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
  // Rank quyết định thứ tự; mục không có rank giữ thứ tự tạo (thứ tự trong `items`).
  const ranks = ranksOf(items);
  const byRank = (x: string, y: string) => ranks.get(x)! - ranks.get(y)!;
  rootIds.sort(byRank);
  for (const node of Object.values(byId)) node.childIds.sort(byRank);

  const visit = (id: string) => {
    const node = byId[id];
    if (node.childIds.length === 0) {
      node.totalLeaves = node.status === 'cancelled' ? 0 : 1;
      node.doneLeaves = node.status === 'done' ? 1 : 0;
      // Mục thiếu ngày tính trọng số 1 ngày.
      const weight = node.start && node.end ? duration(node.start, node.end) : 1;
      node.totalWork = node.status === 'cancelled' ? 0 : weight;
      node.doneWork = leafProgress(node) * node.totalWork;
    } else {
      node.childIds.forEach(visit);
      const children = node.childIds.map((c) => byId[c]);
      const active = children.filter((c) => c.status !== 'cancelled');
      // Mọi con đều Cancelled thì ngày vẫn tính từ tất cả con.
      const dated = active.length ? active : children;
      const span = spanDates(dated);
      node.start = span.start;
      node.end = span.end;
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

export interface Dates {
  start?: string;
  end?: string;
}

/** Mọi ngày đang có của các mục, từ sớm tới muộn (chuỗi YYYY-MM-DD so theo từ điển là đúng thứ tự). */
const allDates = (list: readonly Dates[]): string[] =>
  list.flatMap(({ start, end }) => [start, end].filter((d): d is string => !!d)).sort();

/**
 * Ngày của mục cha: bắt đầu sớm nhất trong các ngày bắt đầu, kết thúc muộn nhất trong các ngày kết thúc.
 * Hai mốc ngược nhau thì lấy sớm nhất và muộn nhất trong mọi ngày.
 */
export function spanDates(list: readonly Dates[]): Dates {
  const starts = list.flatMap((c) => c.start ?? []).sort();
  const ends = list.flatMap((c) => c.end ?? []).sort();
  const start = starts[0];
  const end = ends.at(-1);
  if (!start || !end || start <= end) return { start, end };
  const all = allDates(list);
  return { start: all[0], end: all.at(-1) };
}

/** Bản sao của mục với hai ngày mới; ngày trống thì bỏ hẳn trường. */
export function withDates(item: Item, start: string | undefined, end: string | undefined): Item {
  const next: Item = { ...item, start, end };
  if (!start) delete next.start;
  if (!end) delete next.end;
  return next;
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
  const kept = same ? item : withDates({ ...item, status }, start, end);
  // Không còn gì để tính thì về 0, không để lộ số cũ đang lưu.
  return storeProgress(kept, progressPercent(computed) ?? 0);
}

/** Ngày sớm nhất và muộn nhất của mọi mục trong các nhánh, gồm cả mục Cancelled. */
export function timeSpan(tree: Tree, rootIds: string[]): { first: string; last: string } | null {
  const all = allDates(rootIds.flatMap((id) => subtreeIds(tree, id)).map((id) => tree.byId[id]));
  return all.length ? { first: all[0], last: all[all.length - 1] } : null;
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
    const shift = (date: string | undefined) => date && addDays(date, days);
    next[child] = withDates(it, shift(it.start), shift(it.end));
  }
  return next;
}

/** Đặt ngày cho mục không có con; thiếu ngày nào thì bỏ trống ngày đó. Mục có con không đặt trực tiếp được. */
export function setLeafDates(items: Items, id: string, start: string | undefined, end: string | undefined): Items {
  const it = items[id];
  if (!it || (start && end && start > end)) return items;
  if ((start || undefined) === it.start && (end || undefined) === it.end) return items;
  if (Object.values(items).some((c) => c.parentId === id)) return items;
  return { ...items, [id]: withDates(it, start, end) };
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
export function resizeSubtree(items: Items, id: string, start: string | undefined, end: string | undefined): Items {
  if (!items[id] || !start || !end || start > end) return items;
  const tree = buildTree(items);
  const node = tree.byId[id];
  // Cha thiếu ngày thì không có khoảng cũ để co giãn.
  if (node.childIds.length === 0 || !node.start || !node.end || (node.start === start && node.end === end)) return items;
  const before = duration(node.start, node.end);
  const after = duration(start, end);
  // Nhân trước chia sau để nửa ngày không bị lệch do số thực.
  const scale = (offset: number) => Math.round((offset * after) / before);
  const next = { ...items };
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
  for (const leaf of datingLeaves(tree, id)) {
    // Mốc cuối không tính vào khoảng nên ngày kết thúc cộng thêm 1.
    const from = leaf.start ? clamp(scale(diffDays(node.start, leaf.start)), 0, after - 1) : null;
    // Mỗi mục đủ hai ngày còn ít nhất một ngày.
    const to = leaf.end ? clamp(scale(diffDays(node.start, leaf.end) + 1), (from ?? 0) + 1, after) : null;
    const item = next[leaf.id];
    const dates = {
      start: from === null ? undefined : addDays(start, from),
      end: to === null ? undefined : addDays(start, to - 1),
    };
    if (item.start !== dates.start || item.end !== dates.end) next[leaf.id] = withDates(item, dates.start, dates.end);
  }
  return next;
}

const hasChildren = (items: Items, id: string) => Object.values(items).some((c) => c.parentId === id);

/** Đổi ngày của một mục bất kỳ: mục cuối nhánh đặt thẳng, mục cha co giãn cấp dưới. */
export function setRange(items: Items, id: string, start: string | undefined, end: string | undefined): Items {
  return hasChildren(items, id) ? resizeSubtree(items, id, start, end) : setLeafDates(items, id, start, end);
}

/**
 * Đổi (hoặc xóa, với chuỗi rỗng) ngày bắt đầu, giữ ngày kết thúc. Bắt đầu muộn hơn kết thúc: cha dời cả nhánh,
 * mục lá còn một ngày.
 */
export function changeStart(items: Items, id: string, start: string): Items {
  if (!items[id]) return items;
  const node = buildTree(items).byId[id];
  if (node.childIds.length === 0) {
    const end = start && node.end && start > node.end ? start : node.end;
    return setLeafDates(items, id, start, end);
  }
  if (!start || !node.start) return items;
  if (node.end && start <= node.end) return setRange(items, id, start, node.end);
  return shiftSubtree(items, id, diffDays(node.start, start));
}

/** Đổi số ngày, giữ ngày bắt đầu. Chưa có ngày bắt đầu thì không đổi. */
export function changeDuration(items: Items, id: string, days: number): Items {
  if (!items[id] || !Number.isInteger(days) || days < 1 || days > MAX_DURATION) return items;
  const { start } = buildTree(items).byId[id];
  return start ? setRange(items, id, start, addDays(start, days - 1)) : items;
}

/** Trả ngày của các mục về giá trị đã ghi lại. */
export function restoreDates(items: Items, previous: Record<string, Pick<Item, 'start' | 'end'>>): Items {
  const next = { ...items };
  for (const [id, { start, end }] of Object.entries(previous)) {
    if (next[id]) next[id] = withDates(next[id], start, end);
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
      : withDates({ ...next[oldParentId], status: before.status }, before.start, before.end);
  // Xóa rồi thêm lại để mục nằm cuối danh sách con của cha mới.
  delete next[id];
  next[id] = { ...items[id], parentId: newParentId };
  if (items[id].rank !== undefined) next[id].rank = Math.max(...ranksOf(items).values()) + 1;
  // Đổi cha thì nhận số mới ở cha mới; cấp dưới giữ số riêng nên key đổi theo phần đầu.
  if (items[id].no !== undefined) {
    const no = nextChildNo(items, newParentId);
    next[id] = { ...next[id], no };
    next[newParentId] = { ...next[newParentId], lastChildNo: no };
  }
  return next;
}

/** Vì sao không đổi được hạn chót sang `end`; rỗng là đổi được. */
export function endMoveProblem(node: Pick<Computed, 'childIds' | 'start'>, end: string): string {
  if (node.childIds.length > 0 && !node.start) return 'Mục cha chưa có ngày bắt đầu nên không co giãn được. Sửa ở panel Chi tiết.';
  if (node.start && end < node.start) return 'Không thể đặt hạn trước ngày bắt đầu.';
  return '';
}
