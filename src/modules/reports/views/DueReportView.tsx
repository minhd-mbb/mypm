import { Fragment, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useCanUse } from '../../../shared/auth/session';
import { ModuleFrame } from '../../../shared/layout/ModuleFrame';
import { addDays, formatShort, todayIso } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import {
  leafProgress,
  REPORT_LIMIT,
  ScopeTree,
  StatusPill,
  TypeBadge,
  UrgentFlag,
  useHolidayDates,
  useLockedScope,
  useProjectTree,
  useRightsOf,
  workingDaysLeft,
} from '../../projects';
import { ReportTabs } from '../components/ReportTabs';
import { buildDue, DUE_FILTERS, readFilter, WARN_DAYS, type DueRow } from '../domain/due';
import { useCheckInRows } from '../store/useCheckInRows';

function Row({ row, today, holidays }: { row: DueRow; today: string; holidays: ReadonlySet<string> | null }) {
  const { node, path, blocker } = row;
  const canOpen = useCanUse('projects');
  const left = node.end && holidays ? workingDaysLeft(today, node.end, holidays) : null;
  const overdue = !!node.end && node.end < today;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line-contrast px-3 py-2 text-sm first:border-t-0">
      <div className="min-w-0 flex-1 basis-60">
        <div className="flex min-w-0 items-center gap-2">
          <TypeBadge type={node.type} />
          {canOpen ? (
            <Link to={`/projects/list?item=${node.id}`} className="truncate font-medium hover:underline">
              {node.name}
            </Link>
          ) : (
            <span className="truncate font-medium">{node.name}</span>
          )}
          <UrgentFlag node={node} />
        </div>
        <p className="truncate text-xs text-secondary">{path}</p>
        {blocker && <p className="truncate text-xs text-secondary">Chờ “{blocker}” xong</p>}
      </div>
      <StatusPill status={node.status} />
      <Tooltip content="Hoàn thành">
        <span className="w-10 text-right text-xs text-secondary tabular-nums">
          <span className="sr-only">Hoàn thành </span>
          {leafProgress(node)}%
        </span>
      </Tooltip>
      <span className="min-w-44 text-right text-xs text-secondary tabular-nums">
        {node.end ? formatShort(node.end) : 'Chưa có hạn'}
        {left !== null && (
          <span className={overdue ? 'ml-2 font-bold text-danger' : 'ml-2'}>
            {overdue ? `trễ ${-left} ngày làm việc` : `còn ${left} ngày làm việc`}
          </span>
        )}
      </span>
    </li>
  );
}

export default function DueReportView() {
  const [params, setParams] = useSearchParams();
  const project = useProjectTree();
  // URL không tin cậy: chỉ nhận mã đang có trong cây.
  const wanted = params.get('scope');
  const scopeId = useLockedScope(wanted);
  const filter = readFilter(params.get('filter'));
  const today = todayIso();
  const checkins = useCheckInRows(addDays(today, 1 - WARN_DAYS), addDays(today, 1));
  const holidays = useHolidayDates();
  const rightsOf = useRightsOf();
  const due = useMemo(
    () =>
      buildDue({
        tree: project.tree,
        today,
        scopeId,
        checkedIds: new Set(checkins.rows.map((row) => row.itemId)),
        canCheckIn: (id) => rightsOf(id).edit,
      }),
    [project.tree, today, scopeId, checkins.rows, rightsOf],
  );

  const set = (name: 'filter' | 'scope', value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(name);
    else next.set(name, value);
    setParams(next);
  };
  /** Chưa đọc được check-in thì chưa biết số mục lâu không check-in. */
  const unknown = checkins.state === 'loading' ? '…' : checkins.state === 'error' ? '?' : null;
  const rows = due[filter];

  const content = () => {
    if (project.loadState === 'error') {
      return (
        <EmptyState
          tone="error"
          title="Chưa tải được báo cáo"
          description="Kiểm tra kết nối rồi thử lại."
          action={<Button onClick={project.reload}>Thử lại</Button>}
        />
      );
    }
    if (project.loadState === 'loading') return <EmptyState tone="loading" title="Đang tải…" />;
    if (filter === 'stale' && checkins.state === 'loading') return <EmptyState tone="loading" title="Đang tải…" />;
    if (filter === 'stale' && checkins.state === 'error') {
      return (
        <EmptyState
          tone="error"
          title="Chưa tải được check-in"
          description="Các mục khác của báo cáo vẫn xem được."
          action={<Button onClick={checkins.reload}>Thử lại</Button>}
        />
      );
    }
    if (rows.length === 0) return <EmptyState title="Không có việc nào ở mục này" />;
    return (
      <ul aria-label="Công việc" className="overflow-hidden rounded-lg border border-line-contrast bg-surface">
        {rows.map((row) => (
          <Row key={row.node.id} row={row} today={today} holidays={holidays} />
        ))}
      </ul>
    );
  };

  return (
    <ModuleFrame
      title="Báo cáo"
      sidebar={(onNavigate) => (
        <ScopeTree
          tree={project.tree}
          scopeId={scopeId}
          onPick={(id) => {
            set('scope', id);
            onNavigate();
          }}
        />
      )}
      sidebarResizable
      heading={<h1 className="truncate text-sm font-semibold">Hạn công việc</h1>}
    >
      <div className="flex h-full flex-col">
        <ReportTabs active="due" scope={wanted} />
        <div role="group" aria-label="Tiêu chí" className="flex shrink-0 flex-wrap gap-1 border-b border-line-contrast bg-surface px-3 py-2">
          {DUE_FILTERS.map(({ value, label }) => (
            <Fragment key={value}>
              {/* Bốn mục đầu chia theo hạn; từ đây là các dấu hiệu cần chú ý. */}
              {value === 'late-start' && <span role="separator" aria-orientation="vertical" className="mx-1 w-px self-stretch bg-line-strong" />}
              <ToolbarButton aria-pressed={value === filter} onClick={() => set('filter', value)}>
                {`${label} ${value === 'stale' && unknown ? unknown : due[value].length}`}
              </ToolbarButton>
            </Fragment>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto bg-bar p-3">
          {filter === 'stale' && checkins.truncated && (
            <p className="mb-2 text-sm text-secondary">
              Chỉ đọc được {REPORT_LIMIT} lần check-in mới nhất nên danh sách này có thể thừa mục.
            </p>
          )}
          {content()}
        </div>
      </div>
    </ModuleFrame>
  );
}
