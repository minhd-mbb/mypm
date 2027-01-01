import { Ban, Circle, CircleCheck, CircleDashed, CirclePause, CircleX, Flame, RotateCcw, type AppIcon } from '../../../shared/ui/icons';
import type { ReactNode } from 'react';
import { Button } from '../../../shared/ui/Button';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { isFiltering } from '../domain/filter';
import { useProjectsUi } from '../store/ui';
import {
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
  subtask: 'bg-letter text-body',
};

const TYPE_SHORT: Record<ItemType, string> = { space: 'SP', project: 'P', epic: 'E', task: 'T', subtask: 'ST' };

/** `compact`: chỉ chữ viết tắt, cho ô hẹp như ngày trên lịch. */
export function TypeBadge({ type, compact = false }: { type: ItemType; compact?: boolean }) {
  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold uppercase ${TYPE_STYLE[type]}`}>
      {compact ? TYPE_SHORT[type] : TYPE_LABEL[type]}
    </span>
  );
}

const STATUS_ICON: Record<Status, AppIcon> = {
  todo: Circle,
  in_progress: CircleDashed,
  done: CircleCheck,
  cancelled: CircleX,
  pending: CirclePause,
};

const PILL = 'inline-flex shrink-0 items-center py-0.5 text-[11px] leading-4 whitespace-nowrap';
const FLAG_PILL = `${PILL} gap-1 rounded px-1.5 font-semibold`;
/** Chip trạng thái bo 6px, lề hẹp để vừa cột Trạng thái của Danh sách. */
const STATUS_PILL = `${PILL} gap-0.5 rounded-md px-1`;
const WEIGHT = { normal: 'font-normal', semibold: 'font-semibold', bold: 'font-bold' };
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

export function StatusPill({ status, weight = 'semibold' }: { status: Status; weight?: keyof typeof WEIGHT }) {
  return (
    <span className={`status-${status} ${STATUS_PILL} ${WEIGHT[weight]} ${PILL_COLOR}`}>
      <StatusIcon status={status} decorative />
      {STATUS_LABEL[status]}
    </span>
  );
}

function UrgentPill({ label = 'Gấp' }: { label?: string }) {
  return (
    <span className={`flag-urgent ${FLAG_PILL} ${PILL_COLOR}`}>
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
          <span role="img" aria-label="Gấp" className="flag-urgent inline-flex text-(--st-border)">
            <Flame className="size-3.5" />
          </span>
        ) : (
          <UrgentPill />
        ))}
      {node.urgentCount > 0 && (
        <span role="img" aria-label={`${node.urgentCount} mục con đang Gấp`} className="inline-flex">
          <UrgentPill label={String(node.urgentCount)} />
        </span>
      )}
    </span>
  );
}

/** Trạng thái bằng chữ, cho nhãn của trình đọc màn hình. */
export const statusSummary = (node: Computed): string =>
  `${STATUS_LABEL[node.status]}${node.urgentShown ? ', Gấp' : ''}`;

/**
 * Cách làm nổi việc Urgent và làm mờ mục Cancelled, dùng chung cho các view. Mục Done hiện bình thường.
 * `highlight`: đang lọc, mục khớp hiện rõ nên không làm mờ.
 */
export function rowTone(node: Computed, highlight = false): { row: string; name: string } {
  return {
    row: node.urgentShown
      ? 'bg-(--color-flag-urgent-tint)! shadow-[inset_4px_0_0_var(--color-flag-urgent-border)]'
      : '',
    name: node.status === 'cancelled' ? `${highlight ? '' : 'text-muted '}line-through` : '',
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

/** `off` chưa lọc, `in` chọn "có", `out` loại trừ. */
type FilterMode = 'off' | 'in' | 'out';
const modeOf = (included: boolean, excluded: boolean): FilterMode => (included ? 'in' : excluded ? 'out' : 'off');

function FilterToggle({
  label,
  mode,
  onClick,
  children,
}: {
  label: string;
  mode: FilterMode;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <li>
      <Tooltip content={`Đang loại trừ ${label}`} disabled={mode !== 'out'}>
        <button
          type="button"
          aria-label={mode === 'out' ? `Loại trừ ${label}` : label}
          aria-pressed={mode !== 'off'}
          data-mode={mode}
          className="group inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-lg px-1 text-xs text-secondary hover:bg-ink/8 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none data-[mode=in]:bg-primary data-[mode=in]:text-inverse data-[mode=out]:bg-ink/15 data-[mode=out]:[&>span]:line-through data-[mode=out]:[&>span]:opacity-60 pointer-coarse:min-h-11"
          onClick={onClick}
        >
          {mode === 'out' && <Ban className="size-3.5 text-(--color-status-error-text)" aria-hidden />}
          {children}
        </button>
      </Tooltip>
    </li>
  );
}

/** Chú giải trạng thái, đồng thời là bộ lọc; mọi view dùng chung. */
export function StatusLegend() {
  const { filter, toggleStatusFilter, toggleUrgentFilter, clearFilter } = useProjectsUi();
  return (
    <div className="flex flex-wrap items-center gap-1">
      <ul aria-label="Chú giải trạng thái" className="flex flex-wrap items-center gap-1">
        {STATUSES.map((s) => (
          <FilterToggle
            key={s}
            label={STATUS_LABEL[s]}
            mode={modeOf(filter.statuses.includes(s), !!filter.excluded?.includes(s))}
            onClick={() => toggleStatusFilter(s)}
          >
            <StatusPill status={s} />
          </FilterToggle>
        ))}
        <FilterToggle label="Gấp" mode={modeOf(filter.urgent, !!filter.noUrgent)} onClick={toggleUrgentFilter}>
          <UrgentPill />
        </FilterToggle>
      </ul>
      <Tooltip content="Bỏ lọc">
        <Button variant="icon" size="sm" aria-label="Bỏ lọc" disabled={!isFiltering(filter)} onClick={clearFilter}>
          <RotateCcw className="size-4" aria-hidden />
        </Button>
      </Tooltip>
    </div>
  );
}

/** Chữ dán nhiều dòng vào ô một dòng dữ liệu. */
export const oneLine = (text: string) => text.replace(/\r\n|\r|\n/g, ' ');
