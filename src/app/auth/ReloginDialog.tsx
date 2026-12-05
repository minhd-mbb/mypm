import { useState } from 'react';
import { Dialog } from '../../shared/ui/Dialog';
import { leaveToLogin } from './leave';

/** Phiên đã bị thu hồi: không đóng được, chỉ còn đường đăng nhập lại. */
export function ReloginDialog() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const leave = async () => {
    setBusy(true);
    setFailed(false);
    if (await leaveToLogin()) return;
    setBusy(false);
    setFailed(true);
  };
  return (
    <Dialog
      open
      dismissible={false}
      onClose={() => {}}
      title="User cần đăng nhập lại"
      description="Tài khoản đã bị khóa hoặc đã đổi mật khẩu. Thay đổi chưa lưu sẽ bị bỏ."
      actions={[
        { label: 'Đăng nhập lại', variant: 'primary', autoFocus: true, loading: busy, closeOnClick: false, onClick: () => void leave() },
      ]}
    >
      {failed && (
        <p role="alert" className="text-sm font-semibold text-danger">
          Chưa đăng xuất được. Kiểm tra kết nối rồi thử lại.
        </p>
      )}
    </Dialog>
  );
}
