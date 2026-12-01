/** Thêm nhanh một mục ngay trên Mindmap, không qua bảng nhập. */
import type { NewItem } from './changes';
import { childTypeOf } from './remove';
import { TYPE_LABEL, type Item } from './types';

/**
 * Mục con mới với tên tự đặt, ngày bằng cha nên cha không đổi ngày. `null` khi cha không có cấp dưới, hoặc
 * cấp dưới là Project vì Project cần key do người dùng nhập.
 */
export function quickChild(parent: Item, id: string): NewItem | null {
  const type = childTypeOf(parent.type);
  if (!type || type === 'project') return null;
  return {
    id,
    parentId: parent.id,
    name: `${TYPE_LABEL[type]} mới`,
    description: '',
    start: parent.start,
    end: parent.end,
    status: 'todo',
    urgent: false,
  };
}
