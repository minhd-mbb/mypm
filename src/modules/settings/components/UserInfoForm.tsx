import { useEffect, useState, type FormEvent } from 'react';
import { useSession } from '../../../shared/auth/session';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { useNotice } from '../../../shared/lib/notice';
import { Button } from '../../../shared/ui/Button';
import { Dialog } from '../../../shared/ui/Dialog';
import { ROLE_LABEL, ROLES, type Role } from '../../projects';
import { createUser, deleteUser, updateUser, type ManagedUser, type UserInput } from '../store/users';

const ROLE_HINT: Record<Role, string> = {
  superadmin: 'Toàn quyền, kể cả quản lý user. Không cần gán Space hoặc Project.',
  admin: 'Trong phần được gán: thêm, sửa, xóa từ Epic trở xuống và Project trong Space được gán.',
  user: 'Trong phần được gán: thêm, sửa, xóa từ Epic trở xuống; sửa thông tin Project.',
  viewer: 'Chỉ xem phần được gán.',
};
const NEW_USER: UserInput = { username: '', role: 'viewer', active: true };

export interface UserInfoFormProps {
  /** Bỏ trống khi thêm user mới. */
  user?: ManagedUser;
  /** Đang sửa chính tài khoản đang đăng nhập. */
  self?: boolean;
  onDirty: (dirty: boolean) => void;
  onSaved: (user: ManagedUser) => void;
  onDeleted?: () => void;
}

export function UserInfoForm({ user, self = false, onDirty, onSaved, onDeleted }: UserInfoFormProps) {
  const initial: UserInput = user ? { username: user.username, role: user.role, active: user.active } : NEW_USER;
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const dirty = form.username !== initial.username || form.role !== initial.role || form.active !== initial.active;
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const change = (patch: Partial<UserInput>) => {
    setForm({ ...form, ...patch });
    setError(null);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const result = await (user ? updateUser(user.id, form) : createUser(form));
    setBusy(false);
    if (!result.ok) return setError(result.error);
    useNotice.getState().show('Đã lưu');
    setForm({ username: result.data.username, role: result.data.role, active: result.data.active });
    onDirty(false);
    // Tên của chính mình hiện ở menu tài khoản.
    if (self) void useSession.getState().check();
    onSaved(result.data);
  };

  const remove = async () => {
    if (!user) return;
    setBusy(true);
    const result = await deleteUser(user.id);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    floatMessage.show({ content: `Đã xóa user ${user.username}.`, highlight: 'success', timeout: 5 });
    onDirty(false);
    onDeleted?.();
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <label className="block space-y-1 text-sm">
        <span className="required font-semibold">Username</span>
        <input
          className="field h-10 w-full"
          value={form.username}
          onChange={(event) => change({ username: event.target.value })}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={64}
          aria-required
          aria-label="Username"
        />
      </label>
      <div className="space-y-1 text-sm">
        <label className="block space-y-1">
          <span className="font-semibold">Level</span>
          <select
            className="field h-10 w-full"
            value={form.role}
            disabled={self}
            aria-label="Level"
            onChange={(event) => change({ role: event.target.value as Role })}
          >
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABEL[role]}
              </option>
            ))}
          </select>
        </label>
        <p className="text-secondary">{ROLE_HINT[form.role]}</p>
      </div>
      <label className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-11">
        <input
          type="checkbox"
          className="size-4"
          checked={form.active}
          disabled={self}
          onChange={(event) => change({ active: event.target.checked })}
        />
        Đang active
      </label>
      {self && <p className="text-sm text-secondary">Không tự đổi level hoặc khóa tài khoản của chính bạn.</p>}
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-between gap-2">
        {user && !self ? (
          <Button variant="danger" disabled={busy} onClick={() => setConfirming(true)}>
            Xóa user
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" variant="primary" loading={busy} disabled={!form.username.trim() || (!!user && !dirty)}>
          Lưu
        </Button>
      </div>
      {user && (
        <Dialog
          open={confirming}
          onClose={() => setConfirming(false)}
          title={`Xóa user ${user.username}?`}
          description="Toàn bộ check-in, việc lặp lại, feedback của user này bị xóa theo. Không hoàn tác được."
          actions={[
            { label: 'Hủy', autoFocus: true },
            { label: 'Xóa', variant: 'danger', onClick: () => void remove() },
          ]}
        />
      )}
    </form>
  );
}
