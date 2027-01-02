import { workingDaysLeft } from '../domain/holidays';

interface Props {
  end: string | undefined;
  today: string;
  /** `null` khi chưa tải xong: để trống thay vì đếm thiếu ngày lễ. */
  holidays: ReadonlySet<string> | null;
  closed: boolean;
}

/** Còn lại bao nhiêu ngày làm việc tới hạn; mục không có hạn hoặc đã đóng thì để trống. */
export function DaysLeft({ end, today, holidays, closed }: Props) {
  if (!end || closed || !holidays) return null;
  const overdue = end < today;
  const left = Math.abs(workingDaysLeft(today, end, holidays));
  // Hạn rơi vào cuối tuần, ngày lễ: còn 0 ngày làm việc dù chưa tới hạn.
  const days = left === 0 ? '0 ngày làm việc' : `${left} ngày`;
  return (
    <span className={overdue ? 'font-bold text-danger dark:text-red-300' : ''}>
      {overdue ? `Trễ ${days}` : end === today ? 'Đến hạn hôm nay' : `Còn ${days}`}
    </span>
  );
}
