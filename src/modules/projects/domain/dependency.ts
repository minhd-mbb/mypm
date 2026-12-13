/**
 * Phụ thuộc giữa hai mục cùng cấp: mục trước kết thúc thì mục sau mới được làm, và ngày bắt đầu của mục sau đi theo
 * ngày kết thúc của mục trước. Mỗi mục có tối đa một mục trước (`predecessorId`) và một mục sau. Web và API dùng chung.
 */
import { diffDays } from '../../../shared/lib/dates';
import { buildTree, shiftSubtree, subtreeIds, withDates, type Tree } from './tree';
import { isClosed, TYPE_LABEL, type Item, type Items } from './types';

export function successorOf(items: Items, id: string): string | undefined {
  return Object.values(items).find((item) => item.predecessorId === id)?.id;
}

/** Các cặp `[trước, sau]` mà cả hai mục đang có. */
function linksOf(items: Items): [string, string][] {
  return Object.values(items)
    .filter((item) => item.predecessorId && items[item.predecessorId])
    .map((item) => [item.predecessorId!, item.id]);
}

/** Mục trước chưa xong đang giữ `id` (hoặc cấp trên của nó) lại. */
export function blockerOf(tree: Tree, id: string): Item | undefined {
  for (let current: Item | undefined = tree.byId[id]; current; current = tree.byId[current.parentId ?? '']) {
    const before = tree.byId[current.predecessorId ?? ''];
    if (before && !isClosed(before.status)) return before;
  }
  return undefined;
}

export const blockedBy = (items: Items, id: string): Item | undefined => blockerOf(buildTree(items), id);

/** Nối `fromId` → `toId` có tạo vòng không, tính cả việc mục con phải đợi theo cấp cha. */
function loops(tree: Tree, items: Items, fromId: string, toId: string): boolean {
  const target = new Set(subtreeIds(tree, fromId));
  const seen = new Set<string>();
  const queue = subtreeIds(tree, toId);
  const after = new Map(linksOf(items));
  while (queue.length) {
    const id = queue.pop()!;
    if (target.has(id)) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (let current: Item | undefined = tree.byId[id]; current; current = tree.byId[current.parentId ?? '']) {
      const next = after.get(current.id);
      if (next) queue.push(...subtreeIds(tree, next));
    }
  }
  return false;
}

const CONFLICT = 'Mâu thuẫn với kết nối ở cấp khác: hai kết nối đòi hai ngày bắt đầu khác nhau.';

/** Còn cặp nào lệch ngày: hai kết nối ở hai cấp đòi hai ngày khác nhau nên dời mãi không khớp. */
function misaligned(items: Items): boolean {
  const tree = buildTree(items);
  return linksOf(items).some(([fromId, toId]) => {
    const { end } = tree.byId[fromId];
    return !!end && tree.byId[toId].start !== end;
  });
}

/** Lý do không nối được `fromId` (trước) → `toId` (sau); `null` khi nối được. */
export function linkProblem(items: Items, fromId: string, toId: string, tree = buildTree(items)): string | null {
  const from = tree.byId[fromId];
  const to = tree.byId[toId];
  if (!from || !to) return 'Có mục không tồn tại.';
  if (fromId === toId) return 'Không nối một mục với chính nó.';
  if (from.type !== to.type) return 'Chỉ nối được hai mục cùng cấp.';
  if (from.type === 'space') return `Không nối được ${TYPE_LABEL.space}.`;
  const next = successorOf(items, fromId);
  if (next && next !== toId) return `“${from.name}” đã có mục sau.`;
  if (to.predecessorId && to.predecessorId !== fromId && items[to.predecessorId]) return `“${to.name}” đã có mục trước.`;
  if (loops(tree, items, fromId, toId)) return 'Kết nối này tạo thành vòng.';
  if (!from.end) return `“${from.name}” chưa có ngày kết thúc.`;
  const active = subtreeIds(tree, toId).some((id) => {
    const node = tree.byId[id];
    return node.childIds.length === 0 && (node.status === 'in_progress' || node.status === 'done');
  });
  if (active && !isClosed(from.status)) return `“${to.name}” đang làm hoặc đã xong trong khi “${from.name}” chưa xong.`;
  const linked = { ...items, [toId]: { ...items[toId], predecessorId: fromId } };
  if (misaligned(schedule(linked)) && !misaligned(schedule(items))) return CONFLICT;
  return null;
}

/**
 * Dời mọi mục sau cho bắt đầu đúng ngày mục trước kết thúc (cả nhánh, giữ số ngày). Không có gì đổi thì trả chính
 * `items`.
 */
export function schedule(items: Items): Items {
  const links = linksOf(items);
  if (!links.length) return items;
  let current = items;
  // Dựng cây một lần, chỉ dựng lại sau khi có mục bị dời.
  let tree = buildTree(current);
  // Chuỗi dài nhất bằng số kết nối: mỗi lượt đẩy thêm ít nhất một mắt.
  for (let pass = 0; pass <= links.length; pass++) {
    let moved = false;
    for (const [fromId, toId] of links) {
      const end = tree.byId[fromId].end;
      const start = tree.byId[toId].start;
      if (!end || start === end) continue;
      if (start) current = shiftSubtree(current, toId, diffDays(start, end));
      else {
        current = { ...current };
        for (const id of subtreeIds(tree, toId)) {
          if (tree.byId[id].childIds.length) continue;
          const leaf = current[id];
          current[id] = withDates(leaf, end, leaf.end && leaf.end > end ? leaf.end : end);
        }
      }
      tree = buildTree(current);
      moved = true;
    }
    if (!moved) break;
  }
  return current;
}

/** Mục hoặc một cấp trên của nó vừa chuyển cha. */
function moved(before: Items, after: Items, id: string): boolean {
  for (let current: Item | undefined = after[id]; current; current = after[current.parentId ?? '']) {
    if (before[current.id] && before[current.id].parentId !== current.parentId) return true;
  }
  return false;
}

/** Chuyển cha làm một kết nối sẵn có thành vòng. */
function moveLoops(before: Items, after: Items, old: Tree, next: Tree): boolean {
  if (!Object.values(after).some((item) => before[item.id] && before[item.id].parentId !== item.parentId)) return false;
  const looped = (tree: Tree, items: Items) =>
    linksOf(items).some(([fromId, toId]) => {
      const { predecessorId: _own, ...alone } = items[toId];
      return loops(tree, { ...items, [toId]: alone }, fromId, toId);
    });
  return looped(next, after) && !looped(old, before);
}

const LOOP_AFTER_MOVE = 'Không chuyển được: các kết nối sẽ tạo thành vòng.';

/** Mục cuối nhánh mới chuyển sang In Progress, Done (hoặc mới bị chuyển vào chỗ bị giữ) trong khi còn bị giữ. */
function statusProblem(before: Items, after: Items, old: Tree, tree: Tree): string | null {
  for (const node of Object.values(tree.byId)) {
    if (node.childIds.length || (node.status !== 'in_progress' && node.status !== 'done')) continue;
    const same = before[node.id]?.status === node.status;
    // Mục trước mở lại không kéo trạng thái mục sau, nên giữ nguyên trạng thái chỉ bị xét khi vừa chuyển cha.
    if (same && !moved(before, after, node.id)) continue;
    const holder = blockerOf(tree, node.id);
    if (holder && same && blockerOf(old, node.id)) continue;
    if (holder) return `Chưa thực hiện được “${after[node.id].name}”: hãy hoàn thành “${holder.name}” trước.`;
  }
  return null;
}

const dateMessage = (name: string) => `Ngày bắt đầu do “${name}” quyết định. Hãy sửa ngày kết thúc của “${name}”.`;

/**
 * Kiểm một thao tác của người dùng **trước khi dời lịch**: không chuyển trạng thái khi còn bị giữ, không tự đổi ngày
 * bắt đầu của mục sau. Đổi ngày kết thúc của mục trước thì được, lịch sẽ dời theo.
 */
export function changeProblem(before: Items, after: Items): string | null {
  const links = linksOf(after);
  if (!links.length) return null;
  const old = buildTree(before);
  const next = buildTree(after);
  for (const [fromId, toId] of links) {
    if (before[toId]?.predecessorId !== fromId || !old.byId[fromId]) continue;
    const { end } = next.byId[fromId];
    const { start } = next.byId[toId];
    if (end && old.byId[fromId].end === end && old.byId[toId].start !== start && start !== end) {
      return dateMessage(after[fromId].name);
    }
  }
  if (moveLoops(before, after, old, next)) return LOOP_AFTER_MOVE;
  return statusProblem(before, after, old, next);
}

/** Kiểm thao tác rồi dời lịch: trả dữ liệu đã dời, hoặc lý do thao tác bị chặn. */
export function applyRules(before: Items, wanted: Items): { items: Items } | { problem: string } {
  const problem = changeProblem(before, wanted);
  if (problem) return { problem };
  const items = schedule(wanted);
  if (linksOf(items).length && misaligned(items) && !misaligned(before)) return { problem: CONFLICT };
  return { items };
}

/** Thêm mục dưới `parentId`: không tạo mục đang làm dưới mục bị giữ, không bắt đầu trước mục trước của cấp trên. */
export function createProblem(
  items: Items,
  parentId: string,
  input: { start?: string | null; status?: string },
  /** Cây dựng sẵn khi kiểm nhiều mục một lần. */
  built?: Tree,
): string | null {
  const parent = items[parentId];
  if (!parent || !linksOf(items).length) return null;
  const tree = built ?? buildTree(items);
  if (input.status === 'in_progress' || input.status === 'done') {
    const holder = blockerOf(tree, parentId);
    if (holder) return `Chưa thực hiện được: hãy hoàn thành “${holder.name}” trước.`;
  }
  for (let current: Item | undefined = tree.byId[parentId]; current; current = tree.byId[current.parentId ?? '']) {
    const before = tree.byId[current.predecessorId ?? ''];
    if (input.start && before?.end && input.start < before.end) return dateMessage(before.name);
  }
  return null;
}

/** Kiểm ở API, **sau khi ghi**: kết nối mới hợp lệ, lịch khớp ở chỗ vừa đổi, không chuyển trạng thái khi còn bị giữ. */
export function savedProblem(before: Items, after: Items): string | null {
  const links = linksOf(after);
  if (!links.length) return null;
  const old = buildTree(before);
  const next = buildTree(after);
  for (const [fromId, toId] of links) {
    const added = before[toId]?.predecessorId !== fromId;
    if (added) {
      const { predecessorId: _new, ...alone } = after[toId];
      const problem = linkProblem({ ...after, [toId]: alone }, fromId, toId, next);
      if (problem) return problem;
    }
    const { end } = next.byId[fromId];
    const { start } = next.byId[toId];
    if (!end || start === end) continue;
    if (added || old.byId[fromId]?.end !== end || old.byId[toId]?.start !== start) return dateMessage(after[fromId].name);
  }
  if (moveLoops(before, after, old, next)) return LOOP_AFTER_MOVE;
  return statusProblem(before, after, old, next);
}
