import { CircleAlert, CircleCheck, type AppIcon } from '../../../shared/ui/icons';
import { formatDate } from '../../../shared/lib/dates';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { occurrenceState, type OccurrenceState, type RecurringTask } from '../domain/recurrence';

/** Màu (cùng token với trạng thái), icon và chữ đọc của từng tình trạng. Không chỉ truyền đạt bằng màu. */
/** `unknown`: chưa tải dấu của ngày này nên chưa biết đã làm hay bỏ lỡ. */
type Look = OccurrenceState | 'unknown';
const LOOK: Record<Look, { color: string; Icon: AppIcon | null; label: string; extra: string; legend: string }> = {
  done: { color: 'status-done', Icon: CircleCheck, label: 'đã làm', extra: '', legend: 'Đã làm' },
  missed: { color: 'status-cancelled', Icon: CircleAlert, label: 'bỏ lỡ', extra: '', legend: 'Bỏ lỡ' },
  today: { color: 'status-in_progress', Icon: null, label: 'hôm nay, chưa làm', extra: 'ring-1 ring-(--st-border)', legend: 'Hôm nay' },
  future: { color: 'status-todo', Icon: null, label: 'chưa đến ngày', extra: '', legend: 'Chưa đến ngày' },
  unknown: { color: 'status-todo', Icon: null, label: 'chưa tải trạng thái', extra: '', legend: '' },
};

/** Dáng của badge: dùng chung cho badge và chú giải để hai bên không lệch nhau. */
const BADGE = 'inline-flex max-w-full items-center gap-1 rounded bg-(--st-bg) px-1.5 py-0.5 text-[11px] leading-4 font-semibold text-(--st-text)';
const LEGEND: OccurrenceState[] = ['done', 'missed', 'today', 'future'];

/** Chú giải của Lịch: giải nghĩa màu và icon của badge. Chỉ đọc, vì Lịch không lọc theo trạng thái. */
export function OccurrenceLegend() {
  return (
    <ul aria-label="Chú giải lần xuất hiện" className="flex flex-wrap items-center gap-1.5">
      {LEGEND.map((state) => {
        const { color, Icon, extra, legend } = LOOK[state];
        return (
          <li key={state} className={`${color} ${extra} ${BADGE}`}>
            {Icon && <Icon className="size-3 shrink-0" aria-hidden />}
            {legend}
          </li>
        );
      })}
    </ul>
  );
}

interface Props {
  task: RecurringTask;
  /** Ngày của lần xuất hiện (YYYY-MM-DD). */
  date: string;
  /** Lần này đã được đánh dấu đã làm. */
  marked: boolean;
  /** Dấu của ngày này đã được tải (mặc định có). Chưa tải thì ngày quá khứ, hôm nay hiện trung tính thay vì "bỏ lỡ". */
  known?: boolean;
  onOpen: (taskId: string, date: string) => void;
}

/** Badge viết tắt của một lần xuất hiện trên Lịch tháng và lưới tuần; bấm để mở panel của việc kèm ngày này. */
export function OccurrenceBadge({ task, date, marked, known = true, onOpen }: Props) {
  const state = occurrenceState(date, marked);
  const { color, Icon, label, extra } = LOOK[known || state === 'future' ? state : 'unknown'];
  return (
    <Tooltip content={task.name}>
      <button
        type="button"
        aria-label={`${task.name}, ${formatDate(date)}: ${label}`}
        className={`${color} ${extra} ${BADGE} cursor-pointer hover:opacity-80`}
        onClick={() => onOpen(task.id, date)}
      >
        {Icon && <Icon className="size-3 shrink-0" aria-hidden />}
        <span className="truncate">{task.abbr}</span>
      </button>
    </Tooltip>
  );
}
