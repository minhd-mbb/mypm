/** Rời phiên: đăng xuất, bỏ mọi thứ đang giữ trên trang, về trang đăng nhập. */
import { logoutGuard } from '../../shared/auth/logout';
import { useSession } from '../../shared/auth/session';
import { reloadToLogin } from './reload';

/** `false` khi chưa gọi được API. */
export async function leaveToLogin(): Promise<boolean> {
  if (!(await useSession.getState().logout())) return false;
  // Bỏ cả hàng đợi, nếu không trình duyệt hỏi "rời trang?" lúc tải lại.
  logoutGuard.discard();
  reloadToLogin();
  return true;
}
