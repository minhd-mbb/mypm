import type { Computed, Status } from '../domain/types';

/** Lớp đánh dấu trạng thái, Urgent, Cancelled; Gantt và Lịch dùng chung (CSS ở `index.css`). */
export function markClass(node: Computed, highlight = false): string {
  return [
    `status-${node.status}`,
    node.urgentShown && 'mark-urgent',
    // Chỉ Cancelled bị làm nhạt; đang lọc thì mục khớp hiện rõ.
    node.status === 'cancelled' && !highlight && 'mark-closed',
    node.status === 'cancelled' && 'mark-cancelled',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Token màu của trạng thái, cho thư viện nhận màu qua tham số. */
export const statusVar = (status: Status, part: 'bg' | 'text' | 'border'): string =>
  `var(--color-status-${status === 'in_progress' ? 'progress' : status}-${part})`;
