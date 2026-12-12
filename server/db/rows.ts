import type { Item } from '../../src/modules/projects/domain/types';
import type { ItemRow } from './schema';

/** Một mục của ứng dụng thành một hàng của bảng `items`. */
export function itemToRow(item: Item, sortOrder: number): ItemRow {
  if (item.uid === undefined) throw new Error(`Mục ${item.id} chưa được cấp ID.`);
  return {
    uid: item.uid,
    id: item.id,
    type: item.type,
    parentId: item.parentId,
    sortOrder: item.rank ?? sortOrder,
    name: item.name,
    description: item.description,
    assignee: item.assignee ?? '',
    startDate: item.start ?? null,
    endDate: item.end ?? null,
    status: item.status,
    urgent: item.urgent ?? false,
    progress: item.progress ?? 0,
    code: item.code ?? null,
    no: item.no ?? null,
    lastChildNo: item.lastChildNo ?? null,
  };
}
