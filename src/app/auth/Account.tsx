import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useSession } from '../../shared/auth/session';
import { useAccount } from './accountStore';
import { ChangePasswordDialog } from './ChangePasswordDialog';
import { ReloginDialog } from './ReloginDialog';
import { reloadPage } from './reload';

/** Gắn một lần: kiểm phiên khi đổi route và khi tab hiện lại, và hiện các hộp thoại tài khoản. */
export function Account() {
  const { pathname } = useLocation();
  const relogin = useSession((s) => s.relogin);
  const signedIn = useSession((s) => s.status === 'in');
  const changing = useAccount((s) => s.changing);
  const closeChange = useAccount((s) => s.closeChange);
  const seen = useRef(pathname);
  const userId = useSession((s) => s.user?.id);
  const owner = useRef(userId);

  // Dữ liệu đang giữ trong bộ nhớ thuộc người trước: người khác đăng nhập thì tải lại cả trang.
  useEffect(() => {
    if (userId === undefined) return;
    if (owner.current !== undefined && owner.current !== userId) reloadPage();
    owner.current = userId;
  }, [userId]);

  useEffect(() => {
    if (seen.current === pathname) return;
    seen.current = pathname;
    void useSession.getState().verify();
  }, [pathname]);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible') void useSession.getState().verify();
    };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);

  useEffect(() => {
    if (!signedIn) closeChange();
  }, [signedIn, closeChange]);

  if (relogin) return <ReloginDialog />;
  return changing && signedIn ? <ChangePasswordDialog onClose={closeChange} /> : null;
}
