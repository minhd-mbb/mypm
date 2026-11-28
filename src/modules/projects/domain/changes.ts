/** Hợp đồng ghi dữ liệu giữa giao diện và API. */
import type { Item } from './types';

/** Trường người dùng đổi được. ID, key, số do API quản lý; đổi cha đi bằng `move`. */
export type PatchFields = Partial<Pick<Item, 'name' | 'description' | 'status' | 'urgent' | 'start' | 'end'>>;

export type Change =
  | { op: 'patch'; id: string; fields: PatchFields }
  | { op: 'move'; id: string; parentId: string };

/** Mục đã chuyển cha và số API cấp cho nó (`null` với Project, vốn dùng key chữ). */
export interface Moved {
  id: string;
  no: number | null;
}

export interface SaveResult {
  moved: Moved[];
}

export const MAX_CHANGES = 500;
export const MAX_NAME_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 10000;
