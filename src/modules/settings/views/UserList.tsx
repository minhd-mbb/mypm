import { Plus } from '../../../shared/ui/icons';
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
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-inverse hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:min-h-11"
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
          <table aria-label="Người dùng" className="w-full table-fixed border-collapse bg-surface text-sm">
            <thead className="bg-bar text-[11px] text-muted">
              <tr className="text-left uppercase [&>th]:px-3 [&>th]:py-2 [&>th]:font-medium">
                <th>Tên đăng nhập</th>
                <th className="w-32">Vai trò</th>
                <th className="w-28">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {users.data.map((user) => (
                // Liên kết ở tên phủ cả dòng: bấm đâu cũng mở, Tab vẫn tới tên.
                <tr key={user.id} className="relative h-12 border-b border-line hover:bg-hover">
                  <td className="truncate px-3">
                    <Link
                      to={`/settings/users/${user.id}/info`}
                      className="rounded font-semibold after:absolute after:inset-0 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none"
                    >
                      {user.username}
                    </Link>
                  </td>
                  <td className="px-3 text-secondary">{ROLE_LABEL[user.role]}</td>
                  <td className={`px-3 ${user.active ? 'text-secondary' : 'font-semibold text-danger dark:text-red-300'}`}>
                    {user.active ? 'Active' : 'Inactive'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </SettingsFrame>
  );
}
