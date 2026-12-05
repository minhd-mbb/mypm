/** Gọi API quản lý user (chỉ Superadmin được trả lời). Giao diện không tự gọi `fetch`. */
import { apiFetch } from '../../../shared/auth/session';
import { isRole, type Role } from '../../projects';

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

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const TIMEOUT_MS = 15000;
const FAILED = 'Không thực hiện được. Kiểm tra kết nối rồi thử lại.';

async function call<T>(method: string, path: string, read: (body: unknown) => T | undefined, body?: unknown): Promise<Result<T>> {
  try {
    const response = await apiFetch(`/api/users${path}`, {
      method,
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const answer: unknown = response.status === 204 ? null : await response.json();
    if (response.ok) {
      const data = read(answer);
      return data === undefined ? { ok: false, error: FAILED } : { ok: true, data };
    }
    const { error } = (answer ?? {}) as { error?: unknown };
    return { ok: false, error: typeof error === 'string' ? error : FAILED };
  } catch {
    // Không ghi lỗi kèm nội dung request: có thể có mật khẩu.
    return { ok: false, error: FAILED };
  }
}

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

export const listUsers = () => call('GET', '', listOf('users', isUser));
export const createUser = (input: UserInput) => call('POST', '', oneUser, input);
export const updateUser = (id: string, input: UserInput) => call('PATCH', path(id), oneUser, input);
export const deleteUser = (id: string) => call('DELETE', path(id), nothing);
export const listContainers = () => call('GET', '/containers', listOf('containers', isContainer));
export const readGrants = (id: string) => call('GET', path(id, '/grants'), listOf('itemIds', isText));
export const writeGrants = (id: string, itemIds: string[]) => call('PUT', path(id, '/grants'), nothing, { itemIds });
export const setPassword = (id: string, password: string) => call('POST', path(id, '/password'), nothing, { password });
