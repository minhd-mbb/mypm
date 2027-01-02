/** Lọc công việc theo hạn cho báo cáo. Ngày là YYYY-MM-DD theo giờ máy. */
import { addDays } from '../../../shared/lib/dates';
import { blockerOf, DUE_RULES, leafProgress, openLeaves, WARN_DAYS, type Computed, type Tree } from '../../projects';
import { periodDays } from './period';

export const DUE_FILTERS = [
  { value: 'overdue', label: 'Quá hạn' },
  { value: 'today', label: 'Hôm nay' },
  { value: 'week', label: 'Tuần này' },
  { value: 'next-week', label: 'Tuần sau' },
  { value: 'late-start', label: 'Trễ bắt đầu' },
  { value: 'no-end', label: 'Chưa có hạn' },
  { value: 'at-risk', label: 'Nguy cơ trễ' },
  { value: 'hold', label: 'Hold' },
  { value: 'blocked', label: 'Đang chờ' },
  { value: 'stale', label: 'Lâu không check-in' },
] as const;

export type DueFilter = (typeof DUE_FILTERS)[number]['value'];

/** URL không tin cậy: giá trị lạ về Quá hạn. */
export const readFilter = (raw: string | null): DueFilter =>
  DUE_FILTERS.find((filter) => filter.value === raw)?.value ?? 'overdue';

export { WARN_DAYS };

const RISK_PROGRESS = 50;

export interface DueRow {
  node: Computed;
  /** Đường dẫn các cấp trên, từ Space. */
  path: string;
  /** Tên mục trước đang giữ mục này. */
  blocker?: string;
}

interface Input {
  tree: Tree;
  today: string;
  /** Chỉ tính node này và cấp dưới; `null` hoặc mã không có trong cây là tất cả. */
  scopeId: string | null;
  /** Mục người dùng đã check-in trong `WARN_DAYS` ngày gần nhất. */
  checkedIds: ReadonlySet<string>;
  canCheckIn: (id: string) => boolean;
}

export function buildDue({ tree, today, scopeId, checkedIds, canCheckIn }: Input): Record<DueFilter, DueRow[]> {
  const week = periodDays({ view: 'week', anchor: today });
  const weekEnd = week[6];
  const nextStart = addDays(week[0], 7);
  const nextEnd = addDays(weekEnd, 7);
  const riskEnd = addDays(today, WARN_DAYS);
  const context = { today, checkedIds, canCheckIn };

  const open: DueRow[] = openLeaves(tree, scopeId).map((row) => ({ ...row, blocker: blockerOf(tree, row.node.id)?.name }));

  const ends = (from: string, to: string) => (row: DueRow) => !!row.node.end && row.node.end >= from && row.node.end <= to;
  const tests: Record<DueFilter, (row: DueRow) => boolean> = {
    overdue: ({ node }) => DUE_RULES.overdue(node, context),
    today: ({ node }) => DUE_RULES.today(node, context),
    week: ends(today, weekEnd),
    'next-week': ends(nextStart, nextEnd),
    'late-start': ({ node }) => node.status === 'todo' && !!node.start && node.start < today,
    'no-end': ({ node }) => !node.end,
    'at-risk': (row) => ends(today, riskEnd)(row) && leafProgress(row.node) < RISK_PROGRESS,
    hold: ({ node }) => DUE_RULES.hold(node, context),
    blocked: (row) => row.blocker !== undefined,
    stale: ({ node }) => DUE_RULES.stale(node, context),
  };

  return Object.fromEntries(DUE_FILTERS.map(({ value }) => [value, open.filter(tests[value])])) as Record<
    DueFilter,
    DueRow[]
  >;
}
