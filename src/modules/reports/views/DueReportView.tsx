import { Fragment, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useCanUse } from '../../../shared/auth/session';
import { ModuleFrame } from '../../../shared/layout/ModuleFrame';
import { addDays, formatShort, todayIso } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import {
  leafProgress,
  REPORT_LIMIT,
  ScopeTree,
  DaysLeft,
  StatusPill,
  TypeBadge,
  UrgentFlag,
  useHolidayDates,
  useLockedScope,
  useProjectTree,
  useRightsOf,
  useCheckInRows,
} from '../../projects';
import { ReportTabs } from '../components/ReportTabs';
import { buildDue, DUE_FILTERS, readFilter, WARN_DAYS, type DueRow } from '../domain/due';

/** Điện thoại: mỗi dòng xếp thành khối, tên chiếm cả hàng. */
const CELL = 'px-3 py-1.5 align-middle max-sm:block';

function Row({ row, today, holidays }: { row: DueRow; today: string; holidays: ReadonlySet<string> | null }) {
  const { node, path, blocker } = row;
  const canOpen = useCanUse('projects');
  return (
    <tr className="border-b border-line hover:bg-hover max-sm:flex max-sm:flex-wrap max-sm:items-center">
      <td className={`${CELL} max-sm:basis-full`}>
        <div className="flex min-w-0 items-center gap-2">
          <TypeBadge type={node.type} />
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
              {canOpen ? (
                <Link to={`/projects/list?item=${node.id}`} className="line-clamp-2 min-w-0 font-medium break-words hover:underline">
                  {node.name}
                </Link>
              ) : (
                <span className="line-clamp-2 min-w-0 font-medium break-words">{node.name}</span>
              )}
              <UrgentFlag node={node} />
            </div>
            <p className="truncate text-xs text-secondary">{path}</p>
            {blocker && <p className="truncate text-xs text-secondary">Chờ “{blocker}” xong</p>}
          </div>
        </div>
      </td>
      <td className={`${CELL} text-center text-[11px]`}>
        <StatusPill status={node.status} />
      </td>
      <td className={`${CELL} text-center text-xs text-secondary tabular-nums`}>
        {node.end ? formatShort(node.end) : 'Chưa có hạn'}
      </td>
      <td data-left className={`${CELL} text-center text-xs text-secondary tabular-nums`}>
        <DaysLeft end={node.end} today={today} holidays={holidays} closed={false} />
      </td>
      <td className={`${CELL} text-center text-xs text-secondary tabular-nums`}>{leafProgress(node)}%</td>
    </tr>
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
      <table aria-label="Công việc" className="w-full border-collapse text-sm max-sm:block sm:table-fixed">
        <thead className="sticky top-0 z-10 bg-bar text-[11px] text-muted max-sm:hidden">
          <tr className="text-center whitespace-nowrap uppercase [&>th]:px-3 [&>th]:py-2 [&>th]:font-medium">
            <th>Công việc</th>
            <th className="w-32">Trạng thái</th>
            <th className="w-24">Kết thúc</th>
            <th className="w-36">Còn lại</th>
            <th aria-label="Hoàn thành" className="w-16">
              %
            </th>
          </tr>
        </thead>
        <tbody className="max-sm:block">
          {rows.map((row) => (
            <Row key={row.node.id} row={row} today={today} holidays={holidays} />
          ))}
        </tbody>
      </table>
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
      tabs={<ReportTabs active="due" scope={wanted} />}
    >
      <div className="flex h-full flex-col">
        <div role="group" aria-label="Tiêu chí" className="ui-view-toolbar flex shrink-0 flex-wrap items-center gap-1 px-3 py-2">
          {DUE_FILTERS.map(({ value, label }) => (
            <Fragment key={value}>
              {/* Bốn mục đầu chia theo hạn; từ đây là các dấu hiệu cần chú ý. */}
              {value === 'late-start' && <span role="separator" aria-orientation="vertical" className="mx-1 w-px self-stretch bg-line-strong" />}
              <ToolbarButton
                aria-pressed={value === filter}
                count={value === 'stale' && unknown ? unknown : due[value].length}
                alert={value === 'overdue' && due[value].length > 0}
                onClick={() => set('filter', value)}
              >
                {label}
              </ToolbarButton>
            </Fragment>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-line bg-surface">
          {filter === 'stale' && checkins.truncated && (
            <p className="px-3 py-2 text-sm text-secondary">
              Chỉ đọc được {REPORT_LIMIT} lần check-in mới nhất nên danh sách này có thể thừa mục.
            </p>
          )}
          {content()}
        </div>
      </div>
    </ModuleFrame>
  );
}
