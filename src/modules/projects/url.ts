/**
 * Đọc và dựng URL của module Dự án: `/projects/<view>?scope=<id>&item=<id>`.
 * URL là dữ liệu không tin cậy: chỉ nhận giá trị có trong danh sách cho phép.
 */
import { childTypeOf } from './domain/remove';
import type { Items } from './domain/types';
import { isItemId } from './domain/validate';

export const VIEW_KEYS = ['today', 'list', 'calendar', 'recurring', 'gantt', 'kanban', 'excel', 'mindmap'] as const;
export type ViewKey = (typeof VIEW_KEYS)[number];

export const isViewKey = (value: unknown): value is ViewKey => VIEW_KEYS.includes(value as ViewKey);

/** Giá trị của `new=` khi thêm Space (không trùng mã mục nào). */
export const ROOT_PARENT = 'root';

/** Bộ lọc của view Hôm nay ngoài "Của tôi" (không có `tab`). */
export const TODAY_TABS = ['urgent', 'overdue', 'due', 'hold', 'stale'] as const;
export type TodayTab = (typeof TODAY_TABS)[number];

export interface ProjectQuery {
  scopeId: string | null;
  itemId: string | null;
  /** Mục cha đang được thêm cấp dưới, hoặc `ROOT_PARENT`. */
  newParentId?: string;
  /** Bộ lọc đang chọn của view Hôm nay; không có là Của tôi. */
  tab?: TodayTab;
}

/** Trả về id nếu đúng dạng và đang tồn tại; `Object.hasOwn` chặn "constructor", "__proto__"… */
function existingId(value: string | null, items: Items): string | null {
  return value !== null && isItemId(value) && Object.hasOwn(items, value) ? value : null;
}

export function parseQuery(search: string, items: Items): ProjectQuery {
  const params = new URLSearchParams(search);
  const itemId = existingId(params.get('item'), items);
  // Đang xem chi tiết thì không mở bảng thêm; Subtask không có cấp dưới.
  const wanted = itemId ? null : params.get('new');
  const parent = existingId(wanted, items);
  const tab = TODAY_TABS.find((value) => value === params.get('tab'));
  const newParentId =
    wanted === ROOT_PARENT ? ROOT_PARENT : parent && childTypeOf(items[parent].type) ? parent : null;
  return {
    scopeId: existingId(params.get('scope'), items),
    itemId,
    ...(newParentId ? { newParentId } : {}),
    ...(tab ? { tab } : {}),
  };
}

/** Chuỗi query chuẩn; tham số lạ không được giữ lại. */
export function buildSearch({ scopeId, itemId, newParentId, tab }: ProjectQuery): string {
  const params = new URLSearchParams();
  if (scopeId) params.set('scope', scopeId);
  if (itemId) params.set('item', itemId);
  if (newParentId) params.set('new', newParentId);
  if (tab) params.set('tab', tab);
  const text = params.toString();
  return text ? `?${text}` : '';
}
