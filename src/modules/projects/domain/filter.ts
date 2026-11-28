/** Lọc theo trạng thái và cờ Urgent. Cấp cha của mục khớp được giữ lại để biết vị trí. */
import type { Tree } from './tree';
import type { Computed, Status } from './types';

export interface StatusFilter {
  statuses: Status[];
  urgent: boolean;
}

export interface FilterResult {
  /** Mục đúng bộ lọc. */
  matched: Set<string>;
  /** Mục không khớp nhưng có cấp dưới khớp. */
  context: Set<string>;
}

export const NO_FILTER: StatusFilter = { statuses: [], urgent: false };

export const isFiltering = ({ statuses, urgent }: StatusFilter): boolean => urgent || statuses.length > 0;

export const toggleStatus = (filter: StatusFilter, status: Status): StatusFilter => ({
  ...filter,
  statuses: filter.statuses.includes(status)
    ? filter.statuses.filter((s) => s !== status)
    : [...filter.statuses, status],
});

/** Thuộc một trong các trạng thái đã chọn, và nếu lọc Urgent thì chính mục đang Urgent. */
export const matchesFilter = (node: Computed, { statuses, urgent }: StatusFilter): boolean =>
  (statuses.length === 0 || statuses.includes(node.status)) && (!urgent || node.urgentShown);

/** `null` khi không lọc. */
export function filterTree(tree: Tree, rootIds: readonly string[], filter: StatusFilter): FilterResult | null {
  if (!isFiltering(filter)) return null;
  const matched = new Set<string>();
  const context = new Set<string>();
  /** Nhánh này có mục khớp hay không. */
  const visit = (id: string): boolean => {
    const node = tree.byId[id];
    // `map` rồi mới xét để mọi nhánh con đều được duyệt.
    const below = node.childIds.map(visit).includes(true);
    const self = matchesFilter(node, filter);
    if (self) matched.add(id);
    else if (below) context.add(id);
    return self || below;
  };
  rootIds.forEach(visit);
  return { matched, context };
}
