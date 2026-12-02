import { CircleAlert, CircleCheck, type LucideIcon } from 'lucide-react';
import { formatDate } from '../../../shared/lib/dates';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { occurrenceState, type OccurrenceState, type RecurringTask } from '../domain/recurrence';

/** Màu (cùng token với trạng thái), icon và chữ đọc của từng tình trạng. Không chỉ truyền đạt bằng màu. */
const LOOK: Record<OccurrenceState, { color: string; Icon: LucideIcon | null; label: string; extra: string }> = {
  done: { color: 'status-done', Icon: CircleCheck, label: 'đã làm', extra: '' },
  missed: { color: 'status-cancelled', Icon: CircleAlert, label: 'bỏ lỡ', extra: '' },
  today: { color: 'status-in_progress', Icon: null, label: 'hôm nay, chưa làm', extra: 'ring-1 ring-(--st-border)' },
  future: { color: 'status-todo', Icon: null, label: 'chưa đến ngày', extra: '' },
};

interface Props {
  task: RecurringTask;
  /** Ngày của lần xuất hiện (YYYY-MM-DD). */
  date: string;
  /** Lần này đã được đánh dấu đã làm. */
  marked: boolean;
  onOpen: (taskId: string, date: string) => void;
}

/** Badge viết tắt của một lần xuất hiện trên Lịch tháng và lưới tuần; bấm để mở panel của việc kèm ngày này. */
export function OccurrenceBadge({ task, date, marked, onOpen }: Props) {
  const { color, Icon, label, extra } = LOOK[occurrenceState(date, marked)];
  return (
    <Tooltip content={task.name}>
      <button
        type="button"
        aria-label={`${task.name}, ${formatDate(date)}: ${label}`}
        className={`${color} ${extra} inline-flex max-w-full cursor-pointer items-center gap-1 rounded bg-(--st-bg) px-1.5 py-0.5 text-[11px] leading-4 font-semibold text-(--st-text) hover:opacity-80`}
        onClick={() => onOpen(task.id, date)}
      >
        {Icon && <Icon className="size-3 shrink-0" aria-hidden />}
        <span className="truncate">{task.abbr}</span>
      </button>
    </Tooltip>
  );
}
