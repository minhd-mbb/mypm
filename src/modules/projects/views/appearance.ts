import { isClosed, type Computed, type Status } from '../domain/types';

/** Lớp đánh dấu trạng thái, Urgent, đã đóng; Gantt và Lịch dùng chung (CSS ở `index.css`). */
export function markClass(node: Computed): string {
  return [
    `status-${node.status}`,
    node.urgentShown && 'mark-urgent',
    isClosed(node.status) && 'mark-closed',
    node.status === 'cancelled' && 'mark-cancelled',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Token màu của trạng thái, cho thư viện nhận màu qua tham số. */
export const statusVar = (status: Status, part: 'bg' | 'text' | 'border'): string =>
  `var(--color-status-${status === 'in_progress' ? 'progress' : status}-${part})`;
