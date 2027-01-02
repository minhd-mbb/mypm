/**
 * Việc cần chú ý theo hạn và theo check-in. Màn Hôm nay và Báo cáo dùng chung, nên hai nơi luôn cùng một con số.
 * Ngày là YYYY-MM-DD theo giờ máy.
 */
import { addDays } from '../../../shared/lib/dates';
import type { Tree } from './tree';
import { isClosed, type Computed } from './types';

/** Ngưỡng "1 tuần" của Nguy cơ trễ và Lâu không check-in. */
export const WARN_DAYS = 7;

export interface LeafRow {
  node: Computed;
  /** Đường dẫn các cấp trên, từ Space. */
  path: string;
}

/**
 * Epic, Task, Subtask không có cấp dưới và chưa đóng, gần hạn trước, chưa có hạn xuống cuối.
 * `scopeId` rỗng hoặc không có trong cây là tất cả.
 */
export function openLeaves(tree: Tree, scopeId: string | null): LeafRow[] {
  const rows: LeafRow[] = [];
  const visit = (id: string, names: string[]) => {
    const node = tree.byId[id];
    if (node.childIds.length === 0) {
      if (node.type !== 'space' && node.type !== 'project' && !isClosed(node.status)) rows.push({ node, path: names.join(' / ') });
      return;
    }
    for (const child of node.childIds) visit(child, [...names, node.name]);
  };
  if (scopeId !== null && Object.hasOwn(tree.byId, scopeId)) {
    const names: string[] = [];
    for (let up = tree.byId[scopeId].parentId; up; up = tree.byId[up].parentId) names.unshift(tree.byId[up].name);
    visit(scopeId, names);
  } else {
    for (const id of tree.rootIds) visit(id, []);
  }
  return rows.sort(
    (a, b) =>
      (a.node.end ?? '9999').localeCompare(b.node.end ?? '9999') || a.node.name.localeCompare(b.node.name, 'vi'),
  );
}

export interface DueContext {
  today: string;
  /** Mục đã check-in trong `WARN_DAYS` ngày gần nhất. */
  checkedIds: ReadonlySet<string>;
  canCheckIn: (id: string) => boolean;
}

type Rule = (node: Computed, context: DueContext) => boolean;

export const DUE_RULES: Record<'overdue' | 'today' | 'hold' | 'stale', Rule> = {
  overdue: (node, { today }) => !!node.end && node.end < today,
  today: (node, { today }) => node.end === today,
  hold: (node) => node.status === 'pending',
  stale: (node, { today, checkedIds, canCheckIn }) =>
    node.status === 'in_progress' &&
    (!node.start || node.start <= addDays(today, -WARN_DAYS)) &&
    !checkedIds.has(node.id) &&
    canCheckIn(node.id),
};

/** Số việc đang mở (`openLeaves`) nằm dưới mỗi node; node không có thì không có khóa. */
export function openCounts(tree: Tree): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { node } of openLeaves(tree, null)) {
    for (let up = node.parentId; up; up = tree.byId[up].parentId) counts[up] = (counts[up] ?? 0) + 1;
  }
  return counts;
}
