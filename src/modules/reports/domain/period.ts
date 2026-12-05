/** Kỳ của báo cáo: tuần (Thứ Hai đến Chủ nhật) hoặc tháng, xác định bằng một ngày mốc. */
import { addDays, formatDate, formatShort, isoOfLocalDate, weekday } from '../../../shared/lib/dates';

export type ReportView = 'week' | 'month';

export interface Period {
  view: ReportView;
  /** Một ngày bất kỳ trong kỳ, YYYY-MM-DD. */
  anchor: string;
}

const isDay = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
};

/** URL là dữ liệu không tin cậy: giá trị lạ thì dùng mặc định (tuần chứa hôm nay). */
export function readPeriod(params: URLSearchParams, today: string): Period {
  const date = params.get('date') ?? '';
  return { view: params.get('view') === 'month' ? 'month' : 'week', anchor: isDay(date) ? date : today };
}

const monthStart = (day: string) => `${day.slice(0, 7)}-01`;

/** Ngày đầu của tháng cách `delta` tháng. */
const shiftMonth = (day: string, delta: number) => {
  const [year, month] = day.split('-').map(Number);
  return isoOfLocalDate(new Date(year, month - 1 + delta, 1));
};

export function periodDays({ view, anchor }: Period): string[] {
  const first = view === 'week' ? addDays(anchor, -((weekday(anchor) + 6) % 7)) : monthStart(anchor);
  const days = [first];
  const end = view === 'week' ? addDays(first, 7) : shiftMonth(anchor, 1);
  for (let day = addDays(first, 1); day < end; day = addDays(day, 1)) days.push(day);
  return days;
}

export const shiftPeriod = ({ view, anchor }: Period, delta: -1 | 1): Period => ({
  view,
  anchor: view === 'week' ? addDays(anchor, 7 * delta) : shiftMonth(anchor, delta),
});

export function periodLabel(period: Period): string {
  const { view, anchor } = period;
  if (view === 'month') return `Tháng ${anchor.slice(5, 7)}/${anchor.slice(0, 4)}`;
  const days = periodDays(period);
  return `${formatShort(days[0])} – ${formatDate(days[days.length - 1])}`;
}
