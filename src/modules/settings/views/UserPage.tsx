import { ArrowLeft } from '../../../shared/ui/icons';
import { useCallback, useRef, useState, type MouseEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useSession } from '../../../shared/auth/session';
import { NotFoundPage } from '../../../shared/layout/NotFoundPage';
import { Button } from '../../../shared/ui/Button';
import { Dialog } from '../../../shared/ui/Dialog';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { Tabs } from '../../../shared/ui/Tabs';
import { SettingsFrame } from '../components/SettingsFrame';
import { UserAccessForm } from '../components/UserAccessForm';
import { UserInfoForm } from '../components/UserInfoForm';
import { UserPasswordForm } from '../components/UserPasswordForm';
import { listUsers, type ManagedUser } from '../store/users';
import { useLoad } from '../store/useLoad';

const TABS = [
  { key: 'info', label: 'Thông tin' },
  { key: 'access', label: 'Phân quyền' },
  { key: 'password', label: 'Cấp lại mật khẩu' },
];
const LIST = '/settings/users';

/** Một user: ba tab, mỗi tab tự lưu phần của mình. Không có mã trên URL là đang thêm user mới. */
export function UserPage() {
  const { id, tab = 'info' } = useParams();
  const navigate = useNavigate();
  const ownId = useSession((s) => s.user?.id);
  const [users, reload] = useLoad(listUsers);
  /** Bản vừa lưu, mới hơn danh sách đã tải. */
  const [saved, setSaved] = useState<ManagedUser | null>(null);
  const dirty = useRef(false);
  const [leaving, setLeaving] = useState<string | null>(null);

  const setDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  const guard = (to: string, event: MouseEvent) => {
    if (!dirty.current || to.endsWith(`/${tab}`)) return;
    event.preventDefault();
    setLeaving(to);
  };

  const loaded = users.state === 'ready' ? users.data.find((one) => one.id === id) : undefined;
  const user = saved && saved.id === id ? saved : loaded;
  if (id !== undefined && (!TABS.some((one) => one.key === tab) || (users.state === 'ready' && !user))) {
    return <NotFoundPage />;
  }

  return (
    <SettingsFrame title={id === undefined ? 'Thêm user' : (user?.username ?? 'Người dùng')}>
      <section className="mx-auto max-w-xl space-y-4">
        <Link
          to={LIST}
          onClick={(event) => guard(LIST, event)}
          className="inline-flex min-h-8 items-center gap-1 text-sm text-link hover:underline pointer-coarse:min-h-11"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Danh sách người dùng
        </Link>
        {id !== undefined && (
          <Tabs
            label="Phần thông tin user"
            onSelect={guard}
            items={TABS.map((one) => ({ to: `${LIST}/${id}/${one.key}`, label: one.label }))}
          />
        )}
        <div className="rounded-xl border border-line bg-surface p-5">
          {id === undefined ? (
            <UserInfoForm onDirty={setDirty} onSaved={(created) => navigate(`${LIST}/${created.id}/password`)} />
          ) : users.state === 'error' ? (
            <EmptyState tone="error" title={users.error} action={<Button onClick={reload}>Thử lại</Button>} />
          ) : !user ? (
            <EmptyState tone="loading" title="Đang tải…" />
          ) : tab === 'info' ? (
            <UserInfoForm
              key={user.id}
              user={user}
              self={user.id === ownId}
              onDirty={setDirty}
              onSaved={setSaved}
              onDeleted={() => navigate(LIST)}
            />
          ) : tab === 'access' ? (
            <UserAccessForm key={user.id} user={user} onDirty={setDirty} />
          ) : (
            <UserPasswordForm key={user.id} user={user} self={user.id === ownId} onDirty={setDirty} />
          )}
        </div>
      </section>
      <Dialog
        open={leaving !== null}
        onClose={() => setLeaving(null)}
        title="Bỏ thay đổi chưa lưu?"
        description="Tab này có thay đổi chưa lưu. Chuyển đi thì thay đổi đó mất."
        actions={[
          { label: 'Ở lại', autoFocus: true },
          {
            label: 'Bỏ thay đổi',
            variant: 'danger',
            onClick: () => {
              dirty.current = false;
              if (leaving) navigate(leaving);
            },
          },
        ]}
      />
    </SettingsFrame>
  );
}
