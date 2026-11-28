import type { Change, PatchFields } from '../domain/changes';
import type { Item, Items } from '../domain/types';

const PLAIN_FIELDS = ['name', 'description', 'status', 'start', 'end'] as const;

function changedFields(before: Item, after: Item): PatchFields {
  const fields: Record<string, unknown> = {};
  for (const key of PLAIN_FIELDS) {
    if (before[key] !== after[key]) fields[key] = after[key];
  }
  if (!!before.urgent !== !!after.urgent) fields.urgent = !!after.urgent;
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
    const fields = changedFields(old, item);
    if (Object.keys(fields).length > 0) patches.push({ op: 'patch', id, fields });
  }
  return [...moves, ...patches];
}
