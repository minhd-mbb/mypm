import type { ReactNode } from 'react';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { useProjectsUi } from '../store/ui';

/**
 * Vùng nội dung của view. Không mục nào khớp bộ lọc thì phủ thông báo lên; nội dung vẫn được giữ để
 * không mất vị trí cuộn, tháng đang xem.
 */
export function FilterArea({ empty, className = '', children }: { empty: boolean; className?: string; children: ReactNode }) {
  const clear = useProjectsUi((s) => s.clearFilter);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className={`min-h-0 flex-1 ${className}`} inert={empty}>
        {children}
      </div>
      {empty && (
        <div data-filter-empty className="absolute inset-0 z-40 bg-surface">
          <EmptyState title="Không có mục nào khớp bộ lọc" action={<Button onClick={clear}>Bỏ lọc</Button>} />
        </div>
      )}
    </div>
  );
}
