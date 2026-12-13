import type { Change, PatchFields } from '../domain/changes';
import type { Item, Items } from '../domain/types';

const PLAIN_FIELDS = ['name', 'description', 'status', 'start', 'end'] as const;

function changedFields(before: Item, after: Item, all: Items, next: Items): PatchFields {
  const fields: Record<string, unknown> = {};
  for (const key of PLAIN_FIELDS) {
    // Ngày bị xóa gửi `null` (JSON bỏ mất `undefined`).
    if (before[key] !== after[key]) fields[key] = after[key] ?? null;
  }
  if ((before.assignee ?? '') !== (after.assignee ?? '')) fields.assignee = after.assignee ?? '';
  // Mục trước bị xóa trong cùng thay đổi: database tự bỏ kết nối, không gửi (người xóa có thể không sửa được mục sau).
  const freed = !after.predecessorId && !!all[before.predecessorId!] && !next[before.predecessorId!];
  if (before.predecessorId !== after.predecessorId && !freed) fields.predecessorId = after.predecessorId ?? null;
  if (!!before.urgent !== !!after.urgent) fields.urgent = !!after.urgent;
  if ((before.progress ?? 0) !== (after.progress ?? 0)) fields.progress = after.progress ?? 0;
  return fields as PatchFields;
}

/**
 * Thay đổi cần gửi để biến `before` thành `after`. ID, key và số do API quản lý nên không gửi.
 * Chuyển cha đứng trước.
 */
export function diffItems(before: Items, after: Items): Change[] {
  const moves: Change[] = [];
  const patches: Change[] = [];
  for (const [id, item] of Object.entries(after)) {
    const old = before[id];
    if (!old || old === item) continue;
    if (old.parentId !== item.parentId && item.parentId) moves.push({ op: 'move', id, parentId: item.parentId });
    const fields = changedFields(old, item, before, after);
    // Chuyển cha thì API tự đưa mục xuống cuối.
    if (old.rank !== item.rank && old.parentId === item.parentId) fields.rank = item.rank;
    if (Object.keys(fields).length > 0) patches.push({ op: 'patch', id, fields });
  }
  // Chỉ gửi gốc của nhánh bị xóa; API xóa luôn cấp dưới.
  const removed = Object.values(before).filter((item) => !after[item.id]);
  const deletes: Change[] = removed
    .filter((item) => !item.parentId || after[item.parentId])
    .map((item) => ({ op: 'delete', id: item.id }));
  return [...moves, ...patches, ...deletes];
}
