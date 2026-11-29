import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useSession } from '../../shared/auth/session';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import { MODULES } from '../modules';
import { safeNext } from './next';

/**
 * Chưa đăng nhập thì chỉ dựng trang đăng nhập. Đây chỉ là điều khiển giao diện: API tự kiểm tra
 * phiên của mọi request.
 */
export function AuthGate({ login, children }: { login: ReactNode; children: ReactNode }) {
  const status = useSession((s) => s.status);
  const check = useSession((s) => s.check);
  const { pathname, search, hash } = useLocation();
  const onLogin = pathname === '/login';

  useEffect(() => {
    if (useSession.getState().status === 'unknown') void check();
  }, [check]);

  if (status === 'unknown' || status === 'unreachable') {
    return (
      <div className="min-w-0 flex-1">
        {status === 'unknown' ? (
          <EmptyState tone="loading" title="Đang tải…" />
        ) : (
          <EmptyState
            tone="error"
            title="Không kết nối được"
            description="Kiểm tra API và PostgreSQL đang chạy, rồi thử lại."
            action={<Button onClick={() => void check()}>Thử lại</Button>}
          />
        )}
      </div>
    );
  }

  if (status === 'out') {
    if (onLogin) return login;
    const next = pathname === '/' ? '' : `?next=${encodeURIComponent(pathname + search + hash)}`;
    return <Navigate to={`/login${next}`} replace />;
  }
  if (onLogin) {
    const next = new URLSearchParams(search).get('next');
    return <Navigate to={safeNext(next, MODULES.map((m) => m.id))} replace />;
  }
  return children;
}
