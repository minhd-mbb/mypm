import { Tabs } from '../../../shared/ui/Tabs';

/** Hai trang của module Báo cáo; đổi trang vẫn giữ node đang chọn trên cây. */
export function ReportTabs({ active, scope }: { active: 'due' | 'checkin'; scope: string | null }) {
  const query = scope === null ? '' : `?${new URLSearchParams({ scope })}`;
  return (
    <div className="shrink-0 bg-surface px-3">
      <Tabs
        label="Loại báo cáo"
        items={[
          { to: `/reports/due${query}`, label: 'Hạn công việc', active: active === 'due' },
          { to: `/reports/checkin${query}`, label: 'Check-in', active: active === 'checkin' },
        ]}
      />
    </div>
  );
}
