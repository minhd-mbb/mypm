/** Gọi API quản lý user (chỉ Superadmin được trả lời). Giao diện không tự gọi `fetch`. */
import { isModuleId, type ModuleId } from '../../../shared/domain/modules';
import { isRole, type Role } from '../../projects';
import { call, type Result } from './call';

export interface UserInput {
  username: string;
  role: Role;
  active: boolean;
}

export interface ManagedUser extends UserInput {
  id: string;
}

export interface Container {
  id: string;
  type: 'space' | 'project';
  parentId: string | null;
  name: string;
  code: string;
}

/** Quyền của một user: Space, Project được gán và chức năng được dùng. */
export interface Access {
  itemIds: string[];
  modules: ModuleId[];
}

export type { Result };

const users = <T>(method: string, path: string, read: (body: unknown) => T | undefined, body?: unknown) =>
  call(method, `/api/users${path}`, read, body);

/** Phản hồi là dữ liệu không tin cậy nên được kiểm tra trước khi dùng. */
const isUser = (value: unknown): value is ManagedUser => {
  const { id, username, role, active } = (value ?? {}) as Partial<ManagedUser>;
  return typeof id === 'string' && typeof username === 'string' && isRole(role) && typeof active === 'boolean';
};

const isContainer = (value: unknown): value is Container => {
  const { id, type, name, code } = (value ?? {}) as Partial<Container>;
  return typeof id === 'string' && (type === 'space' || type === 'project') && typeof name === 'string' && typeof code === 'string';
};

const isText = (value: unknown): value is string => typeof value === 'string';

const listOf =
  <T>(key: string, is: (value: unknown) => value is T) =>
  (body: unknown): T[] | undefined => {
    const list = (body as Record<string, unknown> | null)?.[key];
    return Array.isArray(list) && list.every(is) ? list : undefined;
  };

const isStrings = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText);

const readAccessBody = (body: unknown): Access | undefined => {
  const { itemIds, modules } = (body ?? {}) as { itemIds?: unknown; modules?: unknown };
  return isStrings(itemIds) && Array.isArray(modules) && modules.every(isModuleId) ? { itemIds, modules } : undefined;
};

const oneUser = (body: unknown) => {
  const user = (body as { user?: unknown } | null)?.user;
  return isUser(user) ? user : undefined;
};
const nothing = () => true as const;
const path = (id: string, rest = '') => `/${encodeURIComponent(id)}${rest}`;

export const listUsers = () => users('GET', '', listOf('users', isUser));
export const createUser = (input: UserInput) => users('POST', '', oneUser, input);
export const updateUser = (id: string, input: UserInput) => users('PATCH', path(id), oneUser, input);
export const deleteUser = (id: string) => users('DELETE', path(id), nothing);
export const listContainers = () => users('GET', '/containers', listOf('containers', isContainer));
export const readAccess = (id: string) => users('GET', path(id, '/grants'), readAccessBody);
export const writeAccess = (id: string, access: Access) => users('PUT', path(id, '/grants'), nothing, access);
export const setPassword = (id: string, password: string) => users('POST', path(id, '/password'), nothing, { password });
