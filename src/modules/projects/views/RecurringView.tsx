import type { DatesSetInfo } from '@fullcalendar/react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import viLocale from '@fullcalendar/react/locales/vi';
import classicTheme from '@fullcalendar/react/themes/classic';
import { useMemo, useState } from 'react';
import { addDays, isoOfLocalDate } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl';
import { OccurrenceBadge, OccurrenceLegend } from '../components/OccurrenceBadge';
import { leave } from '../../../shared/lib/leaveGuard';
import { RecurringPanel } from '../components/RecurringPanel';
import { RecurringWeek } from '../components/RecurringWeek';
import { useRole } from '../store/rights';
import { occurrencesBetween } from '../domain/recurrence';
import { defaultAssignee, shownIn } from '../domain/recurringScope';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { markKey, useRecurring } from '../store/recurring';

type Mode = 'month' | 'week';
/** Panel đang mở: việc (rỗng là tạo mới) và ngày của lần xuất hiện vừa bấm. */
type Panel = { taskId: string | null; date: string | null };

/** Số badge nhiều nhất trong một ô trước khi gom thành "+n". */
const MAX_PER_DAY = 4;

interface MonthProps {
  /** Mục đang chọn; rỗng là MyPM. */
  scopeId: string | null;
  onOpen: (taskId: string, date: string | null) => void;
  /** Vắng: người này không được thêm. */
  onAdd?: () => void;
}

/** Lưới tháng (FullCalendar) hiện từng lần xuất hiện của việc lặp lại bằng badge. */
function RecurringMonth({ scopeId, onOpen, onAdd }: MonthProps) {
  const tasks = useRecurring((s) => s.tasks);
  const items = useData((s) => s.items);
  const marks = useRecurring((s) => s.marks);
  const load = useRecurring((s) => s.load);
  const range = useRecurring((s) => s.range);
  /** Khoảng ngày đang hiện (cả các ngày của tháng kề), gồm hai đầu. */
  const [visible, setVisible] = useState<{ from: string; to: string } | null>(null);

  const events = useMemo(
    () =>
      visible
        ? Object.values(tasks)
            .filter((task) => shownIn(task, items, scopeId))
            .flatMap((task) =>
              occurrencesBetween(task, visible.from, visible.to).map((date) => ({
                id: markKey(task.id, date),
                title: task.abbr,
                start: date,
                allDay: true,
                extendedProps: { taskId: task.id, date },
              })),
            )
        : [],
    [tasks, items, scopeId, visible],
  );

  const onDates = ({ start, end }: DatesSetInfo) => {
    const from = isoOfLocalDate(start);
    // `end` là ngày đầu tiên sau khoảng.
    const to = addDays(isoOfLocalDate(end), -1);
    setVisible((current) => (current?.from === from && current.to === to ? current : { from, to }));
    void load(from, to);
  };

  return (
    <div className="min-h-0 flex-1 overflow-auto border-t border-line bg-surface p-2 md:p-3">
      <FullCalendar
        plugins={[dayGridPlugin, classicTheme]}
        initialView="dayGridMonth"
        locale={viLocale}
        buttonClass="toolbar-chip"
        toolbarTitleClass="calendar-title"
        height="100%"
        headerToolbar={{ left: 'title', right: onAdd ? 'add today prev,next' : 'today prev,next' }}
        buttons={onAdd ? { add: { text: 'Thêm Công việc', click: onAdd } } : {}}
        events={events}
        dayMaxEvents={MAX_PER_DAY}
        eventColor="transparent"
        datesSet={onDates}
        eventContent={({ event }) => {
          const { taskId, date } = event.extendedProps as { taskId: string; date: string };
          const task = tasks[taskId];
          return task ? (
            <OccurrenceBadge
              task={task}
              date={date}
              marked={!!marks[markKey(taskId, date)]}
              known={!!range && date >= range.from && date <= range.to}
              onOpen={onOpen}
            />
          ) : (
            true
          );
        }}
      />
    </div>
  );
}

/** Lịch dành cho công việc lặp lại: dạng Tháng và dạng Tuần; bấm badge hoặc Thêm Công việc để mở panel. */
export default function RecurringView() {
  const [mode, setMode] = useState<Mode>('month');
  const [panel, setPanel] = useState<Panel | null>(null);
  /** Mở việc khác thay cho việc đang sửa thì hỏi trước; cùng việc, khác ngày thì chữ đã gõ còn nguyên. */
  const open = (taskId: string | null, date: string | null) => {
    const show = () => setPanel({ taskId, date });
    if (panel && panel.taskId === taskId) show();
    else leave(show);
  };
  const loadError = useRecurring((s) => s.loadError);
  const retry = useRecurring((s) => s.retry);
  const { scopeId, setScope } = useProjectRoute();
  const items = useData((s) => s.items);
  const onAdd = useRole() === 'viewer' ? undefined : () => open(null, null);
  const tasks = useRecurring((s) => s.tasks);
  // Ở MyPM chỉ hiện việc gán Space: nói rõ phần còn lại ở đâu, để lưới trống không bị hiểu là mất dữ liệu.
  const hidden = new Map<string, number>();
  if (!scopeId) {
    for (const { itemId } of Object.values(tasks)) {
      if (itemId !== null && Object.hasOwn(items, itemId) && items[itemId].type === 'project') {
        hidden.set(itemId, (hidden.get(itemId) ?? 0) + 1);
      }
    }
  }
  const inProjects = [...hidden.values()].reduce((sum, count) => sum + count, 0);
  const shortcuts = [...hidden].sort(([a], [b]) => items[a].name.localeCompare(items[b].name, 'vi'));

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <SegmentedControl<Mode>
          variant="toolbar"
          label="Kiểu xem Lặp lại"
          value={mode}
          options={[
            { value: 'month', label: 'Tháng' },
            { value: 'week', label: 'Tuần' },
          ]}
          onChange={setMode}
        />
        <OccurrenceLegend />
      </div>
      {loadError && (
        <div role="alert" className="mx-3 mb-2 flex flex-wrap items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-danger dark:text-red-300">
          <span>Chưa tải được công việc lặp lại; trạng thái trên Lịch có thể chưa đúng.</span>
          <Button size="sm" onClick={() => void retry()}>
            Thử lại
          </Button>
        </div>
      )}
      {inProjects > 0 && (
        <div className="mx-3 mb-2 flex flex-wrap items-center gap-2 text-sm text-secondary">
          <p>{`${inProjects} công việc lặp lại đang gán cho Project nên không hiện ở MyPM. Mở Project để xem:`}</p>
          {shortcuts.map(([id, count]) => (
            <Button key={id} size="sm" onClick={() => setScope(id)}>
              {`${items[id].name} (${count})`}
            </Button>
          ))}
        </div>
      )}
      {mode === 'month' ? (
        <RecurringMonth scopeId={scopeId} onOpen={open} onAdd={onAdd} />
      ) : (
        <RecurringWeek scopeId={scopeId} onOpen={open} onAdd={onAdd} />
      )}
      {panel && (
        <RecurringPanel
          key={panel.taskId ?? 'new'}
          taskId={panel.taskId}
          date={panel.date}
          defaultItemId={defaultAssignee(items, scopeId)}
          onClose={() => setPanel(null)}
        />
      )}
    </div>
  );
}
