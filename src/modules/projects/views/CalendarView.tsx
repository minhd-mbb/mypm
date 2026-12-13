import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import viLocale from '@fullcalendar/react/locales/vi';
import classicTheme from '@fullcalendar/react/themes/classic';
import { useMemo, useState } from 'react';
import { formatDate, formatShort, todayIso, weekday } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { SegmentedControl } from '../../../shared/ui/SegmentedControl';
import { rowTone, StatusLegend, TypeBadge } from '../components/common';
import { weekWindow } from '../components/RecurringWeek';
import { isFiltering, matchesFilter } from '../domain/filter';
import { subtreeIds, type Tree } from '../domain/tree';
import { STATUS_LABEL, TYPE_LABEL, type Computed } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useProjectsUi } from '../store/ui';

type Mode = 'month' | 'week';

/** Số badge nhiều nhất trong một ô trước khi gom thành "+n". */
const MAX_PER_DAY = 4;
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

type Due = Computed & { end: string };

const summary = (node: Due) => `${TYPE_LABEL[node.type]} ${node.name}, ${STATUS_LABEL[node.status]}, hạn ${formatDate(node.end)}`;
const FOCUS =
  'focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none';

/** Lịch hạn chót: ngày kết thúc của node đang chọn và mọi cấp dưới. Chỉ xem, bấm thì mở Chi tiết. */
export default function CalendarView({ tree }: { tree: Tree }) {
  const [mode, setMode] = useState<Mode>('month');
  const { scopeId, openDetail } = useProjectRoute();
  const filter = useProjectsUi((s) => s.filter);

  const due = useMemo(() => {
    const roots = scopeId && tree.byId[scopeId] ? [scopeId] : tree.rootIds;
    const filtering = isFiltering(filter);
    return roots
      .flatMap((root) => subtreeIds(tree, root))
      .map((id) => tree.byId[id])
      .filter((node): node is Due => !!node.end && (!filtering || matchesFilter(node, filter)));
  }, [tree, scopeId, filter]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <SegmentedControl<Mode>
          label="Kiểu xem Calendar"
          value={mode}
          options={[
            { value: 'month', label: 'Tháng' },
            { value: 'week', label: 'Tuần' },
          ]}
          onChange={setMode}
        />
        <StatusLegend />
      </div>
      {mode === 'month' ? <Month due={due} onOpen={openDetail} /> : <Week due={due} onOpen={openDetail} />}
    </div>
  );
}

interface Props {
  due: readonly Due[];
  onOpen: (id: string) => void;
}

function Month({ due, onOpen }: Props) {
  const events = useMemo(
    () => due.map((node) => ({ id: node.id, title: node.name, start: node.end, allDay: true })),
    [due],
  );
  const byId = useMemo(() => new Map(due.map((node) => [node.id, node])), [due]);

  return (
    <div className="min-h-0 flex-1 overflow-auto border-t border-line bg-surface p-2 md:p-3">
      <FullCalendar
        plugins={[dayGridPlugin, classicTheme]}
        initialView="dayGridMonth"
        locale={viLocale}
        height="100%"
        headerToolbar={{ left: 'title', right: 'today prev,next' }}
        events={events}
        dayMaxEvents={MAX_PER_DAY}
        eventColor="transparent"
        eventContent={({ event }) => {
          const node = byId.get(event.id);
          if (!node) return true;
          return (
            <button
              type="button"
              data-end={node.id}
              aria-label={summary(node)}
              title={summary(node)}
              className={`status-${node.status} flex w-full min-w-0 cursor-pointer items-center gap-1 rounded border-l-4 border-(--st-border) bg-hover px-1 text-left text-xs text-ink ${FOCUS} ${rowTone(node).row}`}
              onClick={() => onOpen(node.id)}
            >
              <TypeBadge type={node.type} compact />
              <span className={`truncate ${rowTone(node).name}`}>{node.name}</span>
            </button>
          );
        }}
      />
    </div>
  );
}

/** Ngày chạy ngang như Recurring dạng Tuần; bên trái là các mục có hạn trong khung. */
function Week({ due, onOpen }: Props) {
  const today = todayIso();
  const days = useMemo(() => weekWindow(today), [today]);
  const rows = useMemo(
    () =>
      due
        .filter((node) => node.end >= days[0] && node.end <= days[days.length - 1])
        .sort((a, b) => a.end.localeCompare(b.end) || a.name.localeCompare(b.name, 'vi') || a.id.localeCompare(b.id)),
    [due, days],
  );
  const cellTone = (day: string) =>
    day < today ? 'bg-page' : day === today ? 'bg-surface border-x border-x-primary' : 'bg-surface border-x border-x-line';

  return (
    <div className="min-h-0 flex-1 overflow-auto border-t border-line bg-surface">
      {rows.length === 0 ? (
        <EmptyState title="Không có mục nào đến hạn" description={`Từ ${formatShort(days[0])} tới ${formatShort(days[days.length - 1])}.`} />
      ) : (
        <table className="w-max min-w-full table-fixed border-collapse text-sm">
          <thead className="sticky top-0 z-20">
            <tr className="text-center text-[11px] text-secondary">
              <th scope="col" className="sticky left-0 z-30 w-56 bg-surface px-3 py-2 text-left font-medium uppercase">
                Công việc
              </th>
              {days.map((day) => (
                <th key={day} scope="col" data-day={day} className={`w-14 py-1.5 font-medium ${cellTone(day)} ${day === today ? 'text-ink' : ''}`}>
                  <span className="block">{WEEKDAY_SHORT[weekday(day)]}</span>
                  <span className="block tabular-nums">{`${day.slice(8)}/${day.slice(5, 7)}`}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((node) => (
              <tr key={node.id} className="h-10 border-t border-line">
                <th scope="row" className={`sticky left-0 z-10 bg-surface px-2 text-left font-normal ${rowTone(node).row}`}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-56 max-w-full justify-start! gap-2"
                    onClick={() => onOpen(node.id)}
                  >
                    <TypeBadge type={node.type} />
                    <span className={`truncate ${rowTone(node).name}`}>{node.name}</span>
                  </Button>
                </th>
                {days.map((day) => (
                  <td key={day} data-day={day} className={`text-center ${cellTone(day)}`}>
                    {node.end === day && (
                      <button
                        type="button"
                        data-end={node.id}
                        aria-label={summary(node)}
                        title={summary(node)}
                        className={`status-${node.status} inline-block size-4 cursor-pointer rounded-full bg-(--st-border) align-middle ${FOCUS}`}
                        onClick={() => onOpen(node.id)}
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
