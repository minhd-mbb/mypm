import { useState } from 'react';
import { logoutGuard } from '../../shared/auth/logout';
import { Dialog } from '../../shared/ui/Dialog';
import { leaveToLogin } from './leave';

const PROBLEM = {
  unsent: 'Chưa lưu được thay đổi',
  offline: 'Chưa đăng xuất được',
} as const;

/** Gửi hết thay đổi, hỏi nếu còn chữ chưa lưu, rồi đăng xuất. Nơi dùng phải hiện `dialogs`. */
export function useLogout() {
  const [asking, setAsking] = useState<'drafts' | keyof typeof PROBLEM | null>(null);
  const [busy, setBusy] = useState(false);

  const stop = (reason: NonNullable<typeof asking>) => {
    setBusy(false);
    setAsking(reason);
  };
  const leave = async () => {
    setBusy(true);
    if (!(await leaveToLogin())) stop('offline');
  };
  const run = async () => {
    setBusy(true);
    if (!(await logoutGuard.flush())) return stop('unsent');
    if (logoutGuard.hasUnsaved()) return stop('drafts');
    await leave();
  };

  const dialogs = (
    <>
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
            { label: 'Đăng xuất', variant: 'danger', onClick: () => void leave() },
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

  return { busy, start: () => void run(), dialogs };
}
