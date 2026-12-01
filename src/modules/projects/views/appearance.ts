import type { Computed } from '../domain/types';

/** Lớp đánh dấu trạng thái, Urgent, Cancelled; dùng cho thanh Gantt (CSS ở `index.css`). */
export function markClass(node: Computed, highlight = false): string {
  return [
    `status-${node.status}`,
    node.urgentShown && 'mark-urgent',
    // Chỉ Cancelled bị làm nhạt; đang lọc thì mục khớp hiện rõ.
    node.status === 'cancelled' && !highlight && 'mark-closed',
  ]
    .filter(Boolean)
    .join(' ');
}
