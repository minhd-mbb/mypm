import { useState } from 'react';
import { logoutGuard } from '../../shared/auth/logout';
import { Dialog } from '../../shared/ui/Dialog';
import { leaveToLogin } from './leave';

const PROBLEM = {
  unsent: 'Chưa lưu được thay đổi',
  offline: 'Chưa đăng xuất được',
} as const;

/** Hỏi xác nhận, gửi hết thay đổi, hỏi thêm nếu còn chữ chưa lưu, rồi đăng xuất. Nơi dùng phải hiện `dialogs`. */
export function useLogout() {
  const [asking, setAsking] = useState<'confirm' | 'drafts' | keyof typeof PROBLEM | null>(null);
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
      {asking === 'confirm' && (
        <Dialog
          open
          onClose={() => setAsking(null)}
          title="Đăng xuất?"
          description="Bạn sẽ cần đăng nhập lại để dùng tiếp."
          actions={[
            { label: 'Ở lại', autoFocus: true },
            { label: 'Đăng xuất', variant: 'primary', onClick: () => void run() },
          ]}
        />
      )}
      {asking === 'drafts' && (
        <Dialog
          open
          onClose={() => setAsking(null)}
          title="Bỏ nội dung chưa lưu?"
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

  return { busy, start: () => setAsking('confirm'), dialogs };
}
