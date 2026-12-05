/** Việc lặp lại gán vào một Space hoặc Project: hiện ở đâu và gán được vào đâu. */
import type { RecurringTask } from './recurrence';
import { pathTo } from './tree';
import type { Item, Items } from './types';

const find = (items: Items, id: string): Item | undefined => (Object.hasOwn(items, id) ? items[id] : undefined);

/**
 * Việc có hiện khi đang chọn `scopeId` (rỗng là MyPM) không: mục gán là chính mục đang chọn hoặc cấp trên của nó.
 * Ở MyPM chỉ hiện việc gán Space. Việc chưa gán hiện ở mọi nơi.
 */
export function shownIn(task: Pick<RecurringTask, 'itemId'>, items: Items, scopeId: string | null): boolean {
  if (task.itemId === null) return true;
  const item = find(items, task.itemId);
  if (!item) return false;
  if (!scopeId) return item.type === 'space';
  return pathTo(items, scopeId).some((p) => p.id === item.id);
}

/** Space, Project gán được (Space khung thì không), mỗi Space đứng trước các Project của nó. */
export function assignableItems(items: Items): Item[] {
  const all = Object.values(items);
  return all
    .filter((item) => item.type === 'space')
    .flatMap((space) => [space, ...all.filter((item) => item.type === 'project' && item.parentId === space.id)])
    .filter((item) => !item.frame);
}

/** Mục gán mặc định của việc mới: Project đang mở, hoặc Space đang chọn; rỗng là phải tự chọn. */
export function defaultAssignee(items: Items, scopeId: string | null): string {
  const path = scopeId ? pathTo(items, scopeId) : [];
  const target = path.find((p) => p.type === 'project') ?? path.find((p) => p.type === 'space');
  return target && !target.frame ? target.id : '';
}
