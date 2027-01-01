import { ChevronRight, Plus } from '../../../shared/ui/icons';
import { Link } from 'react-router';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ROLE_LABEL } from '../../projects';
import { SettingsFrame } from '../components/SettingsFrame';
import { listUsers } from '../store/users';
import { useLoad } from '../store/useLoad';

export function UserList() {
  const [users, reload] = useLoad(listUsers);
  return (
    <SettingsFrame title="Người dùng">
      <section className="mx-auto max-w-2xl space-y-3">
        <div className="flex justify-end">
          <Link
            to="/settings/users/new"
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold tracking-wide uppercase text-inverse hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:min-h-11"
          >
            Thêm user
            <Plus className="size-4" aria-hidden />
          </Link>
        </div>
        {users.state === 'loading' && <EmptyState tone="loading" title="Đang tải…" />}
        {users.state === 'error' && (
          <EmptyState tone="error" title={users.error} action={<Button onClick={reload}>Thử lại</Button>} />
        )}
        {users.state === 'ready' && (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {users.data.map((user) => (
              <li key={user.id}>
                <Link
                  to={`/settings/users/${user.id}/info`}
                  className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm hover:bg-hover focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none focus-visible:ring-inset"
                >
                  <span className="min-w-0 flex-1 truncate font-semibold">{user.username}</span>
                  <span className="text-secondary">{ROLE_LABEL[user.role]}</span>
                  <span className={`w-16 text-right ${user.active ? 'text-secondary' : 'font-semibold text-danger'}`}>
                    {user.active ? 'Active' : 'Inactive'}
                  </span>
                  <ChevronRight className="size-4 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </SettingsFrame>
  );
}
