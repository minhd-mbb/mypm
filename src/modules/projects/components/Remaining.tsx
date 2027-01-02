import { todayIso } from '../../../shared/lib/dates';
import { isClosed, type Computed } from '../domain/types';
import { useHolidayDates } from '../store/holidays';
import { DaysLeft } from './DaysLeft';

/** Dòng Còn lại trong khung chi tiết. Tách riêng để ngày lễ chỉ tải khi khung đang mở. */
export function Remaining({ node }: { node: Computed }) {
  const holidays = useHolidayDates();
  const closed = isClosed(node.status);
  if (!node.end || closed || !holidays) return null;
  return (
    <p className="text-sm text-secondary">
      Thời hạn (ngày làm việc): <DaysLeft end={node.end} today={todayIso()} holidays={holidays} closed={closed} />
    </p>
  );
}
