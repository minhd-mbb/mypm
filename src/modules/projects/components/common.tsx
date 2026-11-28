import { Circle, CircleCheck, CircleDashed, CirclePause, CircleX, Flame, type LucideIcon } from 'lucide-react';
import {
  isClosed,
  STATUS_LABEL,
  STATUSES,
  TYPE_LABEL,
  type Computed,
  type ItemType,
  type Status,
} from '../domain/types';

const TYPE_STYLE: Record<ItemType, string> = {
  space: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
  project: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
  epic: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-500/20 dark:text-fuchsia-200',
  task: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  subtask: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
};

export function TypeBadge({ type }: { type: ItemType }) {
  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${TYPE_STYLE[type]}`}>
      {TYPE_LABEL[type]}
    </span>
  );
}

const STATUS_ICON: Record<Status, LucideIcon> = {
  todo: Circle,
  in_progress: CircleDashed,
  done: CircleCheck,
  cancelled: CircleX,
  pending: CirclePause,
};

const PILL = 'inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap';
const PILL_COLOR = 'bg-(--st-bg) text-(--st-text)';

/** `decorative`: bên cạnh đã có chữ nêu trạng thái, trình đọc màn hình bỏ qua icon. */
export function StatusIcon({
  status,
  size = 'sm',
  decorative = false,
}: {
  status: Status;
  size?: 'sm' | 'md';
  decorative?: boolean;
}) {
  const Icon = STATUS_ICON[status];
  return (
    <span
      className={`status-${status} inline-flex shrink-0 text-(--st-border)`}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': STATUS_LABEL[status] })}
    >
      <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} />
    </span>
  );
}

export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`status-${status} ${PILL} ${PILL_COLOR}`}>
      <StatusIcon status={status} decorative />
      {STATUS_LABEL[status]}
    </span>
  );
}

function UrgentPill({ label = 'Urgent' }: { label?: string }) {
  return (
    <span className={`flag-urgent ${PILL} ${PILL_COLOR}`}>
      <Flame className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}

/** Dấu Urgent của chính mục và số mục cấp dưới đang Urgent. `compact`: chỉ icon cho mục đó. */
export function UrgentFlag({ node, compact = false }: { node: Computed; compact?: boolean }) {
  if (!node.urgentShown && node.urgentCount === 0) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1">
      {node.urgentShown &&
        (compact ? (
          <span role="img" aria-label="Urgent" className="flag-urgent inline-flex text-(--st-border)">
            <Flame className="size-3.5" />
          </span>
        ) : (
          <UrgentPill />
        ))}
      {node.urgentCount > 0 && (
        <span role="img" aria-label={`${node.urgentCount} mục con đang Urgent`} className="inline-flex">
          <UrgentPill label={String(node.urgentCount)} />
        </span>
      )}
    </span>
  );
}

/** Trạng thái bằng chữ, cho nhãn của trình đọc màn hình. */
export const statusSummary = (node: Computed): string =>
  `${STATUS_LABEL[node.status]}${node.urgentShown ? ', Urgent' : ''}`;

/** Cách làm nổi việc Urgent và làm mờ mục đã đóng, dùng chung cho các view. */
export function rowTone(node: Computed): { row: string; name: string } {
  return {
    row: node.urgentShown
      ? 'bg-(--color-flag-urgent-tint)! shadow-[inset_4px_0_0_var(--color-flag-urgent-border)]'
      : '',
    name: isClosed(node.status) ? `text-muted${node.status === 'cancelled' ? ' line-through' : ''}` : '',
  };
}

/** Chữ chỉ thị của trạng thái trên Danh sách. */
export const STATUS_LETTER: Record<Status, string> = {
  todo: 'T',
  in_progress: 'P',
  done: 'D',
  cancelled: 'C',
  pending: 'H',
};

/** Tên trạng thái với chữ chỉ thị được gạch chân và tô màu. */
function MarkedLabel({ status }: { status: Status }) {
  const label = STATUS_LABEL[status];
  const letter = STATUS_LETTER[status];
  const at = label.indexOf(letter);
  return (
    <>
      {label.slice(0, at)}
      <span className={`status-${status} font-normal text-(--st-border) underline underline-offset-2`}>{letter}</span>
      {label.slice(at + 1)}
    </>
  );
}

/** `letters`: chú giải khớp với cột chữ ở Danh sách. */
export function StatusLegend({ letters = false }: { letters?: boolean }) {
  return (
    <ul aria-label="Chú giải trạng thái" className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      {STATUSES.map((s) => (
        <li key={s} className="text-xs text-secondary">
          {letters ? <MarkedLabel status={s} /> : <StatusPill status={s} />}
        </li>
      ))}
      <li>
        <UrgentPill />
      </li>
    </ul>
  );
}
