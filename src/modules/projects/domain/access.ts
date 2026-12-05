/**
 * Quyền theo level, dùng chung cho API (chốt chặn) và giao diện (chỉ ẩn, khóa). Phạm vi (Space, Project được gán)
 * kiểm riêng; các hàm ở đây giả định mục nằm trong phạm vi.
 */
import type { PatchFields } from './changes';
import { childTypeOf } from './remove';
import type { Item, ItemType } from './types';

export const ROLES = ['superadmin', 'admin', 'user', 'viewer'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  superadmin: 'Superadmin',
  admin: 'Admin',
  user: 'User',
  viewer: 'Viewer',
};

export const isRole = (value: unknown): value is Role => ROLES.includes(value as Role);

export const canWrite = (role: Role): boolean => role !== 'viewer';

/** Thêm, xóa, chuyển mục cấp `type`. Với Project còn cần được gán cả Space. */
export function canCreate(role: Role, type: ItemType): boolean {
  if (role === 'superadmin') return true;
  if (role === 'viewer' || type === 'space') return false;
  return type !== 'project' || role === 'admin';
}

/** Giá trị giao diện ghi vào mục cha khi nó mất con cuối, hoặc khi chuyển con đi. */
const ROLLUP: readonly string[] = ['start', 'end', 'status', 'progress'] satisfies (keyof PatchFields)[];

export function canPatch(role: Role, type: ItemType, fields: readonly string[]): boolean {
  if (role === 'superadmin') return true;
  if (role === 'viewer') return false;
  if (type !== 'space') return true;
  return role === 'admin' && fields.every((field) => ROLLUP.includes(field));
}

export interface Rights {
  /** Sửa tên, mô tả, ngày, trạng thái, tiến độ, Urgent. */
  edit: boolean;
  /** Xóa, chuyển sang cha khác. */
  remove: boolean;
  /** Thêm cấp con. */
  add: boolean;
}

const NO_RIGHTS: Rights = { edit: false, remove: false, add: false };

/** Quyền trên một mục đang thấy, cho giao diện. `parent` cần để biết Project nằm trong Space khung hay không. */
export function rightsOf(role: Role, item: Item | undefined, parent: Item | undefined): Rights {
  if (!item || item.frame || !canWrite(role)) return NO_RIGHTS;
  const all = role === 'superadmin';
  const child = childTypeOf(item.type);
  return {
    edit: all || item.type !== 'space',
    remove: canCreate(role, item.type) && (all || item.type !== 'project' || !parent?.frame),
    add: !!child && canCreate(role, child),
  };
}
