import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { logoutGuard } from '../../shared/auth/logout';
import { useSession } from '../../shared/auth/session';
import { Button } from '../../shared/ui/Button';
import { Dialog } from '../../shared/ui/Dialog';
import { Tooltip } from '../../shared/ui/Tooltip';
import { reloadToLogin } from './reload';

const LABEL = 'Đăng xuất';
const PROBLEM = {
  unsent: 'Chưa lưu được thay đổi',
  offline: 'Chưa đăng xuất được',
} as const;

/** Gửi hết thay đổi, hỏi nếu còn chữ chưa lưu, rồi đăng xuất. `layout` giống `ModuleSwitcher`. */
export function LogoutButton({ layout }: { layout: 'rail' | 'list' }) {
  const logout = useSession((s) => s.logout);
  const [asking, setAsking] = useState<'drafts' | keyof typeof PROBLEM | null>(null);
  const [busy, setBusy] = useState(false);

  const stop = (reason: NonNullable<typeof asking>) => {
    setBusy(false);
    setAsking(reason);
  };
  const leave = async () => {
    setBusy(true);
    if (!(await logout())) return stop('offline');
    logoutGuard.discard();
    reloadToLogin();
  };
  const start = async () => {
    setBusy(true);
    if (!(await logoutGuard.flush())) return stop('unsent');
    if (logoutGuard.hasUnsaved()) return stop('drafts');
    await leave();
  };

  return (
    <>
      {layout === 'rail' ? (
        <Tooltip content={LABEL} side="right">
          <Button variant="icon" aria-label={LABEL} loading={busy} onClick={() => void start()}>
            {!busy && <LogOut className="size-5" />}
          </Button>
        </Tooltip>
      ) : (
        <div className="p-2">
          <Button
            variant="ghost"
            className="w-full justify-start!"
            iconStart={<LogOut className="size-5" />}
            loading={busy}
            onClick={() => void start()}
          >
            {LABEL}
          </Button>
        </div>
      )}
      {/* Chặn thao tác trong lúc đăng xuất: thay đổi làm sau khi đã gửi hết sẽ không còn phiên để lưu. */}
      {busy && (
        <Dialog
          open
          dismissible={false}
          onClose={() => {}}
          title="Đang đăng xuất"
          description="Đang gửi các thay đổi còn lại."
          actions={[{ label: 'Đang đăng xuất…', loading: true, closeOnClick: false }]}
        />
      )}
      {asking === 'drafts' && (
        <Dialog
          open
          onClose={() => setAsking(null)}
          title="Đăng xuất?"
          description="Nội dung đang nhập chưa lưu sẽ bị bỏ."
          actions={[
            { label: 'Ở lại', autoFocus: true },
            { label: LABEL, variant: 'danger', onClick: () => void leave() },
          ]}
        />
      )}
      {(asking === 'unsent' || asking === 'offline') && (
        <Dialog
          open
          onClose={() => setAsking(null)}
          title={PROBLEM[asking]}
          description="Bạn vẫn đang đăng nhập. Kiểm tra kết nối rồi thử lại."
          actions={[{ label: 'Đóng', autoFocus: true }]}
        />
      )}
    </>
  );
}
