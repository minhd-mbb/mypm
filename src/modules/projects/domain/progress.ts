/** % hoàn thành của mục cuối nhánh và liên kết hai chiều với trạng thái. */
import type { Item, Items, Status } from './types';

/** % hiển thị, suy theo trạng thái: Done là 100, To Do là 0, đang làm và Hold chưa tới 100. */
export function leafProgress({ status, progress = 0 }: Pick<Item, 'status' | 'progress'>): number {
  if (status === 'done') return 100;
  if (status === 'todo') return 0;
  return status === 'cancelled' ? progress : Math.min(progress, 99);
}

/** Ghi % vào mục; vắng trường nghĩa là 0. */
export function storeProgress(item: Item, value: number): Item {
  if (value === (item.progress ?? 0)) return item;
  const { progress: _old, ...rest } = item;
  return value ? { ...rest, progress: value } : rest;
}

/** Đổi trạng thái: % đổi theo (đang làm, Hold từ 100% còn 99%). */
export function withStatus(item: Item, status: Status): Item {
  const value = leafProgress({ status, progress: leafProgress(item) });
  return storeProgress({ ...item, status }, value);
}

/** Nhập %: trạng thái đổi theo. */
export function withProgress(item: Item, value: number): Item {
  let { status } = item;
  if (value === 100) status = 'done';
  else if (status === 'done') status = value === 0 ? 'todo' : 'in_progress';
  else if (status === 'todo' && value > 0) status = 'in_progress';
  return storeProgress({ ...item, status }, value);
}

/** Đặt % cho mục không có con và chưa Cancelled; còn lại trả nguyên dữ liệu. */
export function setLeafProgress(items: Items, id: string, value: number): Items {
  const item = items[id];
  if (!item || item.status === 'cancelled' || !Number.isInteger(value) || value < 0 || value > 100) return items;
  if (value === leafProgress(item) || Object.values(items).some((c) => c.parentId === id)) return items;
  return { ...items, [id]: withProgress(item, value) };
}
