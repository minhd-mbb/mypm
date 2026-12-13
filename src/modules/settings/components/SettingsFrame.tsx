import { CalendarHeart, Database, Palette, Users, type AppIcon } from '../../../shared/ui/icons';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { useSession } from '../../../shared/auth/session';
import { ModuleFrame } from '../../../shared/layout/ModuleFrame';

const PAGES: { path: string; label: string; icon: AppIcon; superadmin?: boolean }[] = [
  { path: 'appearance', label: 'Giao diện', icon: Palette },
  { path: 'data', label: 'Dữ liệu', icon: Database },
  { path: 'holidays', label: 'Ngày lễ', icon: CalendarHeart, superadmin: true },
  { path: 'users', label: 'Người dùng', icon: Users, superadmin: true },
];

function Links({ onNavigate }: { onNavigate?: () => void }) {
  const superadmin = useSession((s) => s.user?.role === 'superadmin');
  return (
    <nav aria-label="Mục cài đặt" className="flex flex-col gap-1 p-2">
      {PAGES.filter((page) => superadmin || !page.superadmin).map(({ path, label, icon: Icon }) => (
        <NavLink
          key={path}
          to={`/settings/${path}`}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-selected text-selected-ink' : 'hover:bg-hover'}`
          }
        >
          <Icon className="size-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Khung của mọi trang Cài đặt. */
export function SettingsFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <ModuleFrame
      title="Cài đặt"
      sidebar={(onNavigate) => <Links onNavigate={onNavigate} />}
      heading={<h1 className="truncate text-sm font-semibold">{title}</h1>}
    >
      <div className="h-full overflow-y-auto p-4">{children}</div>
    </ModuleFrame>
  );
}
