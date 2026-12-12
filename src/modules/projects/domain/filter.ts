/** Lọc theo trạng thái và cờ Urgent. Cấp cha của mục khớp được giữ lại để biết vị trí. */
import type { Tree } from './tree';
import type { Computed, Status } from './types';

export interface StatusFilter {
  /** Trạng thái chọn "có": thuộc một trong số này. */
  statuses: Status[];
  /** Trạng thái loại trừ. */
  excluded?: Status[];
  /** Chỉ mục đang Urgent. */
  urgent: boolean;
  /** Bỏ mục đang Urgent. */
  noUrgent?: boolean;
}

export interface FilterResult {
  /** Mục đúng bộ lọc. */
  matched: Set<string>;
  /** Mục không khớp nhưng có cấp dưới khớp. */
  context: Set<string>;
}

export const NO_FILTER: StatusFilter = { statuses: [], excluded: [], urgent: false, noUrgent: false };

export const isFiltering = ({ statuses, excluded = [], urgent, noUrgent }: StatusFilter): boolean =>
  urgent || !!noUrgent || statuses.length > 0 || excluded.length > 0;

/** Bấm một trạng thái đi vòng: có → loại trừ → bỏ. */
export function toggleStatus(filter: StatusFilter, status: Status): StatusFilter {
  const { statuses, excluded = [] } = filter;
  const without = (list: Status[]) => list.filter((s) => s !== status);
  if (statuses.includes(status)) return { ...filter, statuses: without(statuses), excluded: [...excluded, status] };
  if (excluded.includes(status)) return { ...filter, statuses, excluded: without(excluded) };
  return { ...filter, statuses: [...statuses, status], excluded };
}

export function toggleUrgent(filter: StatusFilter): StatusFilter {
  if (filter.urgent) return { ...filter, urgent: false, noUrgent: true };
  return { ...filter, urgent: !filter.noUrgent, noUrgent: false };
}

/** Thuộc một trong các trạng thái "có" (nếu chọn), không thuộc trạng thái loại trừ, và đúng điều kiện Urgent. */
export const matchesFilter = (node: Computed, { statuses, excluded = [], urgent, noUrgent }: StatusFilter): boolean =>
  (statuses.length === 0 || statuses.includes(node.status)) &&
  !excluded.includes(node.status) &&
  (!urgent || node.urgentShown) &&
  (!noUrgent || !node.urgentShown);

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
