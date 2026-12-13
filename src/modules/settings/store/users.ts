/** Gọi API quản lý user (chỉ Superadmin được trả lời). Giao diện không tự gọi `fetch`. */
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
export const readGrants = (id: string) => users('GET', path(id, '/grants'), listOf('itemIds', isText));
export const writeGrants = (id: string, itemIds: string[]) => users('PUT', path(id, '/grants'), nothing, { itemIds });
export const setPassword = (id: string, password: string) => users('POST', path(id, '/password'), nothing, { password });
