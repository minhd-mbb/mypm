import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ModuleFrame } from '../../../shared/layout/ModuleFrame';
import { addDays, todayIso } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl';
import { REPORT_LIMIT, useProjectTree } from '../../projects';
import { CheckInGrid } from '../components/CheckInGrid';
import { CheckInJournal } from '../components/CheckInJournal';
import { periodDays, periodLabel, readPeriod, shiftPeriod, type Period, type ReportView } from '../domain/period';
import { buildReport, type JournalFilter } from '../domain/report';
import { useCheckInRows } from '../store/useCheckInRows';

const VIEWS: { value: ReportView; label: string }[] = [
  { value: 'week', label: 'Tuần' },
  { value: 'month', label: 'Tháng' },
];

interface PeriodProps {
  days: string[];
  today: string;
  open: Record<string, boolean>;
  onToggle: (itemId: string, open: boolean) => void;
}

const SUMMARY = 'rounded-lg border border-line-contrast bg-surface px-3 py-1.5';

/** Báo cáo của một kỳ. Nơi gọi đặt `key` theo kỳ nên đổi kỳ là bộ lọc nhật ký trở về rỗng. */
function PeriodReport({ days, today, open, onToggle }: PeriodProps) {
  const project = useProjectTree();
  const checkins = useCheckInRows(days[0], addDays(days[days.length - 1], 1));
  const [filter, setFilter] = useState<JournalFilter>({});
  const report = useMemo(() => buildReport(checkins.rows, project.tree, days), [checkins.rows, project.tree, days]);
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
  const go = (next: Period) => setParams({ view: next.view, date: next.anchor });

  return (
    <ModuleFrame title="Báo cáo" heading={<h1 className="truncate text-sm font-semibold">Báo cáo check-in</h1>}>
      <div className="flex h-full flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line-contrast bg-surface px-3 py-2">
          <SegmentedControl label="Kỳ xem" value={view} options={VIEWS} onChange={(next) => go({ view: next, anchor })} />
          <Button variant="icon" size="sm" aria-label="Kỳ trước" onClick={() => go(shiftPeriod(period, -1))}>
            <ChevronLeft className="size-5" />
          </Button>
          <span aria-live="polite" className="min-w-36 text-center text-sm font-semibold tabular-nums">
            {periodLabel(period)}
          </span>
          <Button variant="icon" size="sm" aria-label="Kỳ sau" onClick={() => go(shiftPeriod(period, 1))}>
            <ChevronRight className="size-5" />
          </Button>
          <Button size="sm" onClick={() => go({ view, anchor: today })}>
            Hôm nay
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto bg-bar p-3">
          <PeriodReport key={`${view}/${days[0]}`} days={days} today={today} open={open} onToggle={onToggle} />
        </div>
      </div>
    </ModuleFrame>
  );
}
