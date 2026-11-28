/**
 * Đọc và dựng URL của module Dự án: `/projects/<view>?scope=<id>&item=<id>`.
 * URL là dữ liệu không tin cậy: chỉ nhận giá trị có trong danh sách cho phép.
 */
import type { Items } from './domain/types';
import { isItemId } from './domain/validate';

export const VIEW_KEYS = ['list', 'calendar', 'gantt', 'mindmap'] as const;
export type ViewKey = (typeof VIEW_KEYS)[number];

export const isViewKey = (value: unknown): value is ViewKey => VIEW_KEYS.includes(value as ViewKey);

export interface ProjectQuery {
  scopeId: string | null;
  itemId: string | null;
}

/** Trả về id nếu đúng dạng và đang tồn tại; `Object.hasOwn` chặn "constructor", "__proto__"… */
function existingId(value: string | null, items: Items): string | null {
  return value !== null && isItemId(value) && Object.hasOwn(items, value) ? value : null;
}

export function parseQuery(search: string, items: Items): ProjectQuery {
  const params = new URLSearchParams(search);
  return { scopeId: existingId(params.get('scope'), items), itemId: existingId(params.get('item'), items) };
}

/** Chuỗi query chuẩn; tham số lạ không được giữ lại. */
export function buildSearch({ scopeId, itemId }: ProjectQuery): string {
  const params = new URLSearchParams();
  if (scopeId) params.set('scope', scopeId);
  if (itemId) params.set('item', itemId);
  const text = params.toString();
  return text ? `?${text}` : '';
}
