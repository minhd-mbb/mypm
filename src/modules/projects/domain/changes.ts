/** Hợp đồng ghi dữ liệu giữa giao diện và API. */
import type { Item } from './types';

/** Trường người dùng đổi được. ID, key, số do API quản lý; đổi cha đi bằng `move`. */
export type PatchFields = Partial<
  Pick<Item, 'name' | 'description' | 'assignee' | 'status' | 'progress' | 'urgent' | 'rank'>
> & {
  /** `null`: xóa ngày. */
  start?: string | null;
  end?: string | null;
  /** `null`: bỏ kết nối với mục trước. */
  predecessorId?: string | null;
};

export type Change =
  | { op: 'patch'; id: string; fields: PatchFields }
  | { op: 'move'; id: string; parentId: string }
  /** Xóa mục cùng toàn bộ cấp dưới. */
  | { op: 'delete'; id: string }
  /** Thêm nhanh một mục con (Mindmap). Cấp và số do API quyết định; `rank` do giao diện đặt sau các anh em. */
  | { op: 'create'; id: string; parentId: string; name: string; rank: number };

/** Mục vừa tạo qua `create` và giá trị API cấp. */
export interface Created {
  id: string;
  uid: number;
  no: number | null;
  rank: number;
}

/** Mục xin tạo. API suy ra cấp từ cha và tự cấp ID, số. `parentId` là `null` khi tạo Space. */
export type NewItem = Pick<Item, 'id' | 'name' | 'description' | 'start' | 'end' | 'status'> & {
  parentId: string | null;
  urgent: boolean;
  /** Bắt buộc với Space và Project, không dùng cho cấp khác. */
  code?: string;
};

/** Nhiều mục tạo một lần dưới cùng một mục, ở trạng thái To Do. */
export interface NewBatch {
  parentId: string;
  items: {
    id: string;
    /** Vị trí (đứng trước) của mục cha trong gói; `null` khi nằm ngay dưới `parentId`. */
    parent: number | null;
    name: string;
    start?: string;
    end?: string;
  }[];
}

/** Mục đã chuyển cha và số API cấp cho nó (`null` với Project, vốn dùng key chữ). */
export interface Moved {
  id: string;
  no: number | null;
}

export interface SaveResult {
  moved: Moved[];
  created?: Created[];
}

export const MAX_CHANGES = 500;
export const MAX_NAME_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 256;
export const MAX_ASSIGNEE_LENGTH = 100;
