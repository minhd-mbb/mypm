/** Quyền của người đang đăng nhập, để giao diện ẩn, khóa. Chốt chặn nằm ở API. */
import { useCallback } from 'react';
import { useSession } from '../../../shared/auth/session';
import { isRole, rightsOf, type Rights, type Role } from '../domain/access';
import { useData } from './data';

/** Chưa rõ level thì coi như thấp nhất. */
export const useRole = (): Role => useSession((s) => (isRole(s.user?.role) ? s.user.role : 'viewer'));

/** Hỏi quyền của nhiều mục (bảng, cây). */
export function useRightsOf(): (id: string) => Rights {
  const role = useRole();
  const items = useData((s) => s.items);
  return useCallback(
    (id: string) => {
      const item = items[id];
      return rightsOf(role, item, item?.parentId ? items[item.parentId] : undefined);
    },
    [role, items],
  );
}

export const useRights = (id: string): Rights => useRightsOf()(id);
