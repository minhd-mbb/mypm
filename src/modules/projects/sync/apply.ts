import type { Change } from '../domain/changes';
import { addItem, childTypeOf, removeSubtree } from '../domain/remove';
import { moveItem, withDates } from '../domain/tree';
import type { Items } from '../domain/types';

/** Áp một gói đã lưu lên bản dữ liệu đã xác nhận, dùng khi không tải lại được từ API. */
export function applyToItems(items: Items, changes: readonly Change[]): Items {
  return changes.reduce((current, change) => {
    if (change.op === 'move') return moveItem(current, change.id, change.parentId);
    if (change.op === 'delete') return removeSubtree(current, change.id);
    if (change.op === 'create') {
      const parent = current[change.parentId];
      const type = parent && childTypeOf(parent.type);
      if (!type || current[change.id]) return current;
      const { id, parentId, name, rank } = change;
      return addItem(current, { id, type, parentId, name, rank, description: '', status: 'todo' });
    }
    const item = current[change.id];
    if (!item) return current;
    const { start, end, predecessorId, ...rest } = change.fields;
    const next = withDates(
      { ...item, ...rest, ...(predecessorId !== undefined && { predecessorId: predecessorId ?? undefined }) },
      start === undefined ? item.start : (start ?? undefined),
      end === undefined ? item.end : (end ?? undefined),
    );
    if (!next.urgent) delete next.urgent;
    if (!next.progress) delete next.progress;
    if (!next.assignee) delete next.assignee;
    if (!next.predecessorId) delete next.predecessorId;
    return { ...current, [change.id]: next };
  }, items);
}
