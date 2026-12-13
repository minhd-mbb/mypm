import { useEffect, useMemo, useRef } from 'react';
import { addDays, todayIso, weekday } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { occurrencesBetween } from '../domain/recurrence';
import { shownIn } from '../domain/recurringScope';
import { useData } from '../store/data';
import { markKey, useRecurring } from '../store/recurring';
import { OccurrenceBadge } from './OccurrenceBadge';

/** Khung cố định: từ T-4 đến T+10 (T là hôm nay), 15 ngày. */
const DAYS_BEFORE = 4;
const DAYS_AFTER = 10;
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/** Các ngày của khung Tuần quanh `today`, dùng chung với view Calendar. */
export const weekWindow = (today: string): string[] =>
  Array.from({ length: DAYS_BEFORE + 1 + DAYS_AFTER }, (_, i) => addDays(today, i - DAYS_BEFORE));

interface Props {
  /** Mục đang chọn; rỗng là MyPM. */
  scopeId: string | null;
  /** Mở panel của việc; `date` rỗng khi bấm vào tên việc. */
  onOpen: (taskId: string, date: string | null) => void;
  /** Vắng: người này không được thêm. */
  onAdd?: () => void;
}

/** Lịch dạng Tuần: ngày chạy ngang, mỗi việc lặp lại một hàng, badge nằm ở ngày xuất hiện. */
export function RecurringWeek({ scopeId, onOpen, onAdd }: Props) {
  const tasks = useRecurring((s) => s.tasks);
  const items = useData((s) => s.items);
  const marks = useRecurring((s) => s.marks);
  const load = useRecurring((s) => s.load);
  const range = useRecurring((s) => s.range);
  const loadError = useRecurring((s) => s.loadError);
  const today = todayIso();
  const days = useMemo(() => weekWindow(today), [today]);
  const first = days[0];
  const last = days[days.length - 1];
  const todayHeader = useRef<HTMLTableCellElement>(null);

  useEffect(() => {
    void load(first, last);
  }, [load, first, last]);

  // Việc đã Done hoặc Cancelled mà không còn lần nào trong khung thì ẩn.
  const rows = useMemo(
    () =>
      Object.values(tasks)
        .filter((task) => shownIn(task, items, scopeId))
        .map((task) => ({ task, found: new Set(occurrencesBetween(task, first, last, today)) }))
        .filter(({ task, found }) => found.size > 0 || (task.status !== 'done' && task.status !== 'cancelled'))
        .sort((a, b) => a.task.name.localeCompare(b.task.name, 'vi') || a.task.id.localeCompare(b.task.id)),
    [tasks, items, scopeId, first, last, today],
  );

  const scrollToToday = () => todayHeader.current?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  const cellTone = (day: string) =>
    day < today ? 'bg-page' : day === today ? 'bg-surface border-x border-x-primary' : 'bg-surface border-x border-x-line';

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 px-3 py-2">
        {onAdd && (
          <Button size="sm" onClick={onAdd}>
            Thêm Công việc
          </Button>
        )}
        <Button size="sm" onClick={scrollToToday}>
          Hôm nay
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto border-t border-line bg-surface">
        {rows.length === 0 ? (
          // Chưa tải xong hoặc tải lỗi thì chưa thể nói là chưa có việc.
          range === null || loadError ? null : <EmptyState
            title="Chưa có công việc lặp lại"
            description={onAdd ? 'Bấm nút Thêm Công việc ở trên để tạo việc lặp lại đầu tiên.' : undefined}
          />
        ) : (
          <table className="w-max min-w-full table-fixed border-collapse text-sm">
            <thead className="sticky top-0 z-20">
              <tr className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                <th scope="col" className="sticky left-0 z-30 w-48 bg-surface px-3 py-2 text-left font-medium uppercase">
                  Công việc
                </th>
                {days.map((day) => (
                  <th
                    key={day}
                    scope="col"
                    ref={day === today ? todayHeader : undefined}
                    data-day={day}
                    data-today={day === today}
                    className={`w-16 py-1.5 font-medium ${cellTone(day)} ${day === today ? 'text-ink' : ''}`}
                  >
                    <span className="block">{WEEKDAY_SHORT[weekday(day)]}</span>
                    <span className="block tabular-nums">{`${day.slice(8)}/${day.slice(5, 7)}`}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ task, found }) => (
                <tr key={task.id} className="h-11 border-t border-line">
                  <th scope="row" className="sticky left-0 z-10 bg-surface px-2 text-left font-normal">
                    <button
                      type="button"
                      className="flex w-full min-w-0 cursor-pointer items-center gap-2 text-left hover:underline"
                      onClick={() => onOpen(task.id, null)}
                    >
                      <span className="shrink-0 rounded bg-hover px-1.5 py-0.5 font-mono text-[11px] font-semibold">
                        {task.abbr}
                      </span>
                      <span className="truncate">{task.name}</span>
                    </button>
                  </th>
                  {days.map((day) => (
                    <td key={day} data-day={day} className={`px-1 text-center ${cellTone(day)}`}>
                      {found.has(day) && (
                        <OccurrenceBadge
                          task={task}
                          date={day}
                          marked={!!marks[markKey(task.id, day)]}
                          known={!!range && day >= range.from && day <= range.to}
                          onOpen={(id, date) => onOpen(id, date)}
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
    </div>
  );
}
