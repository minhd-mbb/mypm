/** Sort hiển thị ở Danh sách: chỉ sắp lại các mục cùng cha, không đụng Rank. */
import { dayCount } from '../../../shared/lib/dates';
import { progressPercent, type Tree } from './tree';
import { STATUSES, type Computed } from './types';

export const SORT_KEYS = ['name', 'status', 'start', 'end', 'days', 'percent'] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export interface Sort {
  key: SortKey;
  dir: 'asc' | 'desc';
}

/** Bấm một cột đi vòng: tăng → giảm → bỏ. */
export function nextSort(current: Sort | null, key: SortKey): Sort | null {
  if (current?.key !== key) return { key, dir: 'asc' };
  return current.dir === 'asc' ? { key, dir: 'desc' } : null;
}

/** Giá trị để so; `null` là ô trống. */
const VALUE: Record<SortKey, (node: Computed) => string | number | null> = {
  name: (node) => node.name,
  status: (node) => STATUSES.indexOf(node.status),
  start: (node) => node.start || null,
  end: (node) => node.end || null,
  days: (node) => dayCount(node.start, node.end),
  percent: progressPercent,
};

/** Bản sao của cây với mọi nhóm cùng cha đã sắp; hòa thì giữ thứ tự Rank, ô trống luôn cuối. */
export function sortTree(tree: Tree, sort: Sort | null): Tree {
  if (!sort) return tree;
  const value = VALUE[sort.key];
  const sign = sort.dir === 'asc' ? 1 : -1;
  const compare = (x: string, y: string) => {
    const a = value(tree.byId[x]);
    const b = value(tree.byId[y]);
    if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
    return sign * (typeof a === 'string' ? a.localeCompare(String(b), 'vi') : a - Number(b));
  };
  const byId: Record<string, Computed> = {};
  for (const node of Object.values(tree.byId)) byId[node.id] = { ...node, childIds: [...node.childIds].sort(compare) };
  return { byId, rootIds: [...tree.rootIds].sort(compare) };
}
