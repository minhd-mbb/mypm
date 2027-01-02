import { ChevronLeft, ChevronRight } from '../../../shared/ui/icons';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ModuleFrame } from '../../../shared/layout/ModuleFrame';
import { addDays, todayIso } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl';
import { REPORT_LIMIT, ScopeTree, useLockedScope, useProjectTree, useCheckInRows } from '../../projects';
import { CheckInGrid } from '../components/CheckInGrid';
import { CheckInJournal } from '../components/CheckInJournal';
import { ReportTabs } from '../components/ReportTabs';
import { periodDays, periodLabel, readPeriod, shiftPeriod, type Period, type ReportView } from '../domain/period';
import { buildReport, type JournalFilter } from '../domain/report';

const VIEWS: { value: ReportView; label: string }[] = [
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' },
];

interface PeriodProps {
  project: ReturnType<typeof useProjectTree>;
  /** Node đang chọn trên cây; `null` là tất cả. */
  scopeId: string | null;
  days: string[];
  today: string;
  open: Record<string, boolean>;
  onToggle: (itemId: string, open: boolean) => void;
}

const SUMMARY = 'rounded-lg border border-line-contrast bg-surface px-3 py-1.5';

/** Báo cáo của một kỳ. Nơi gọi đặt `key` theo kỳ nên đổi kỳ là bộ lọc nhật ký trở về rỗng. */
function PeriodReport({ project, scopeId, days, today, open, onToggle }: PeriodProps) {
  const checkins = useCheckInRows(days[0], addDays(days[days.length - 1], 1));
  const [filter, setFilter] = useState<JournalFilter>({});
  const report = useMemo(
    () => buildReport(checkins.rows, project.tree, days, scopeId),
    [checkins.rows, project.tree, days, scopeId],
  );
  // Chọn node khác thì hết lọc. Đặt lại ngay khi render, không đọc lại API.
  const [filterScope, setFilterScope] = useState(scopeId);
  if (filterScope !== scopeId) {
    setFilterScope(scopeId);
    setFilter({});
  }
  const toggle = (next: JournalFilter) =>
    setFilter((old) => (old.itemId === next.itemId && old.day === next.day ? {} : next));

  if (project.loadState === 'error' || checkins.state === 'error') {
    return (
      <EmptyState
        tone="error"
        title="Chưa tải được báo cáo"
        description="Kiểm tra kết nối rồi thử lại."
        action={
          <Button
            onClick={() => {
              if (project.loadState === 'error') project.reload();
              checkins.reload();
            }}
          >
            Thử lại
          </Button>
        }
      />
    );
  }
  if (project.loadState === 'loading' || checkins.state === 'loading') return <EmptyState tone="loading" title="Đang tải…" />;
  if (report.total === 0) return <EmptyState title="Chưa có lần check-in nào trong kỳ này" />;

  return (
    <div className="flex flex-col gap-3">
      <ul aria-label="Tổng của kỳ" className="flex flex-wrap gap-2 text-sm font-semibold">
        <li className={SUMMARY}>{report.total} lần check-in</li>
        <li className={SUMMARY}>{report.activeDays} ngày có check-in</li>
        <li className={SUMMARY}>{report.itemCount} công việc</li>
      </ul>
      {checkins.truncated && (
        <p className="text-sm text-secondary">Chỉ tính {REPORT_LIMIT} lần mới nhất của kỳ này.</p>
      )}
      <CheckInGrid
        report={report}
        days={days}
        today={today}
        filter={filter}
        onFilter={toggle}
        open={open}
        onToggle={onToggle}
      />
      <CheckInJournal
        journal={report.journal}
        filter={filter}
        filterName={report.rows.find((row) => row.itemId === filter.itemId)?.name}
        onClear={() => setFilter({})}
      />
    </div>
  );
}

export default function CheckInReportView() {
  // Giữ ngoài báo cáo của từng kỳ: đổi kỳ không đóng lại các nhánh đã mở.
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const onToggle = (itemId: string, next: boolean) => setOpen((old) => ({ ...old, [itemId]: next }));
  const [params, setParams] = useSearchParams();
  const today = todayIso();
  const period = readPeriod(params, today);
  const { view, anchor } = period;
  const days = useMemo(() => periodDays({ view, anchor }), [view, anchor]);
  const project = useProjectTree();
  // URL không tin cậy: chỉ nhận mã đang có trong cây.
  const wanted = params.get('scope');
  const scopeId = useLockedScope(wanted);
  const go = (next: Period) =>
    setParams({ view: next.view, date: next.anchor, ...(wanted === null ? {} : { scope: wanted }) });
  const pick = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id === null) next.delete('scope');
    else next.set('scope', id);
    setParams(next);
  };

  return (
    <ModuleFrame
      title="Báo cáo"
      sidebar={(onNavigate) => (
        <ScopeTree
          tree={project.tree}
          scopeId={scopeId}
          onPick={(id) => {
            pick(id);
            onNavigate();
          }}
        />
      )}
      sidebarResizable
      heading={<h1 className="truncate text-sm font-semibold">Báo cáo check-in</h1>}
      tabs={<ReportTabs active="checkin" scope={wanted} />}
    >
      <div className="flex h-full flex-col">
        <div className="ui-view-toolbar flex shrink-0 flex-wrap items-center gap-2 px-3 py-2">
          <SegmentedControl
            variant="toolbar"
            label="Kỳ xem"
            value={view}
            options={VIEWS}
            onChange={(next) => go({ view: next, anchor })}
          />
          <Tooltip content="Kỳ trước">
            <ToolbarButton
              aria-label="Kỳ trước"
              icon={<ChevronLeft className="size-4" />}
              onClick={() => go(shiftPeriod(period, -1))}
            />
          </Tooltip>
          <span aria-live="polite" className="min-w-36 text-center text-sm font-semibold tabular-nums">
            {periodLabel(period)}
          </span>
          <Tooltip content="Kỳ sau">
            <ToolbarButton
              aria-label="Kỳ sau"
              icon={<ChevronRight className="size-4" />}
              onClick={() => go(shiftPeriod(period, 1))}
            />
          </Tooltip>
          <ToolbarButton onClick={() => go({ view, anchor: today })}>Hôm nay</ToolbarButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-line bg-bar p-3">
          <PeriodReport
            key={`${view}/${days[0]}`}
            project={project}
            scopeId={scopeId}
            days={days}
            today={today}
            open={open}
            onToggle={onToggle}
          />
        </div>
      </div>
    </ModuleFrame>
  );
}
