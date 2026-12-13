/** Dựng dữ liệu bảng tính cho nút Xuất Excel. Thuần: không đụng thư viện ghi file. */
import { addDays, dayCount, diffDays, formatShort, weekday } from '../../../shared/lib/dates';
import { progressPercent } from './tree';
import { STATUS_LABEL, TYPE_LABEL, type Computed, type ItemType, type Status } from './types';

export type Unit = 'day' | 'week' | 'month';

export interface ExportRow {
  node: Computed;
  depth: number;
  /** Số thứ tự đang hiện (TT). */
  no: string;
}

export interface ExportCell {
  value?: string | number | Date;
  type?: StringConstructor | NumberConstructor | DateConstructor;
  format?: string;
  fontWeight?: 'bold';
  indent?: number;
  backgroundColor?: string;
  textColor?: string;
  align?: 'left' | 'center' | 'right';
}

export const COLUMN_WIDTHS = [8, 9, 44, 16, 13, 8, 12, 12, 8, 6];
/** Cột Công việc và các cột trước nó được đóng băng. */
export const FROZEN_COLUMNS = 3;
const MAX_PERIODS = 1000;
/** Khoảng ngày dài hơn mức này thì Gantt chia cột theo tuần. */
const MAX_DAY_SPAN = 31;
/** Số ngày trống trước ngày sớm nhất. */
const LEAD_DAYS = 7;
const HEADER_COLOR = '#e2e8f0';
const OFF_COLOR = '#fef08a';
const TODAY_COLOR = '#e9d5ff';
/** Nền dòng theo cấp ở file Gantt; Subtask và mục không có ngày nào thì không màu. */
const LEVEL_COLOR: Partial<Record<ItemType, string>> = {
  space: '#dbeafe',
  project: '#dbeafe',
  epic: '#fef9c3',
  task: '#f1f5f9',
};
const BAR_COLOR: Record<Status, string> = {
  todo: '#94a3b8',
  in_progress: '#93c5fd',
  done: '#86efac',
  cancelled: '#fcd34d',
  pending: '#c4b5fd',
};

export interface GanttOptions {
  today: string;
  /** Ngày lễ dạng `yyyy-mm-dd`. */
  holidays: ReadonlySet<string>;
}

const text = (value: string, extra: ExportCell = {}): ExportCell => ({ value, type: String, ...extra });
const number = (value: number | null): ExportCell => (value === null ? {} : { value, type: Number });
const date = (iso: string | undefined): ExportCell =>
  iso ? { value: new Date(`${iso}T00:00:00Z`), type: Date, format: 'dd/mm/yyyy' } : {};

export interface Period {
  start: string;
  end: string;
  label: string;
}

const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;
const nextMonth = (iso: string) => monthStart(addDays(monthStart(iso), 32));

/** Các cột thời gian phủ từ `first` tới `last`. Quá `MAX_PERIODS` cột thì lên đơn vị thô hơn. */
export function ganttPeriods(first: string, last: string, unit: Unit): Period[] {
  const days = diffDays(first, last) + 1;
  if (unit === 'day' && days > MAX_PERIODS) return ganttPeriods(first, last, 'week');
  if (unit === 'week' && days > MAX_PERIODS * 7) return ganttPeriods(first, last, 'month');
  const periods: Period[] = [];
  let start = unit === 'month' ? monthStart(first) : unit === 'week' ? addDays(first, -((weekday(first) + 6) % 7)) : first;
  while (start <= last && periods.length < MAX_PERIODS) {
    const next = unit === 'month' ? nextMonth(start) : addDays(start, unit === 'week' ? 7 : 1);
    const label = unit === 'month' ? `${start.slice(5, 7)}/${start.slice(0, 4)}` : formatShort(start);
    periods.push({ start, end: addDays(next, -1), label });
    start = next;
  }
  return periods;
}

/** Ô của một dòng ở một cột thời gian: tô màu khi mục rơi vào cột đó (mục một ngày: đúng một cột). */
function barCell(node: Computed, period: Period, background: ExportCell): ExportCell {
  const from = node.start ?? node.end;
  const to = node.end ?? node.start;
  if (!from || !to || to < period.start || from > period.end) return background;
  return { backgroundColor: BAR_COLOR[node.status] };
}

/** Dòng tiêu đề và một dòng cho mỗi mục. `gantt`: thêm cột thời gian bên phải và nền dòng theo cấp. */
export function sheetRows(rows: readonly ExportRow[], gantt?: GanttOptions): ExportCell[][] {
  const dates = rows.flatMap(({ node }) => [node.start, node.end].filter((d): d is string => !!d)).sort();
  const first = dates[0];
  const last = dates[dates.length - 1];
  const unit: Unit | null = gantt && first ? (diffDays(first, last) > MAX_DAY_SPAN ? 'week' : 'day') : null;
  const periods = unit ? ganttPeriods(addDays(first, -LEAD_DAYS), last, unit) : [];
  const head = (label: string, color = HEADER_COLOR) => text(label, { fontWeight: 'bold', backgroundColor: color });
  const headColor = ({ start }: Period) => {
    if (unit !== 'day') return HEADER_COLOR;
    if (start === gantt!.today) return TODAY_COLOR;
    return weekday(start) % 6 === 0 || gantt!.holidays.has(start) ? OFF_COLOR : HEADER_COLOR;
  };
  const header = [
    ...['TT', 'Cấp', 'Công việc', 'Assignee', 'Trạng thái', 'Urgent', 'Bắt đầu', 'Kết thúc', 'Số ngày', '%'].map((label) =>
      head(label),
    ),
    ...periods.map((p) => head(p.label, headColor(p))),
  ];
  return [
    header,
    ...rows.map(({ node, depth, no }) => {
      const color = gantt && (node.start || node.end) ? LEVEL_COLOR[node.type] : undefined;
      const background: ExportCell = color ? { backgroundColor: color } : {};
      const info = [
        text(no),
        text(TYPE_LABEL[node.type]),
        text(node.name, { indent: depth, ...(node.childIds.length ? { fontWeight: 'bold' } : {}) }),
        text(node.assignee ?? ''),
        text(STATUS_LABEL[node.status]),
        text(node.urgentShown ? 'Urgent' : ''),
        date(node.start),
        date(node.end),
        number(dayCount(node.start, node.end)),
        number(progressPercent(node)),
      ];
      return [
        ...info.map((cell) => ({ ...cell, ...background })),
        ...periods.map((p) => barCell(node, p, background)),
      ];
    }),
  ];
}
