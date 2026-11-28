import { Database, Moon, Palette, Sun, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router';
import { ModuleFrame } from '../../shared/layout/ModuleFrame';
import { NotFoundPage } from '../../shared/layout/NotFoundPage';
import { useTheme } from '../../shared/theme';
import { Button } from '../../shared/ui/Button';

const PAGES: { path: string; label: string; icon: LucideIcon }[] = [
  { path: 'appearance', label: 'Giao diện', icon: Palette },
  { path: 'data', label: 'Dữ liệu', icon: Database },
];

function Links({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Mục cài đặt" className="flex flex-col gap-1 p-2">
      {PAGES.map(({ path, label, icon: Icon }) => (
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

function Page({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <ModuleFrame
      title="Cài đặt"
      sidebar={(onNavigate) => <Links onNavigate={onNavigate} />}
      heading={<h1 className="truncate text-sm font-semibold">{title}</h1>}
    >
      <div className="h-full overflow-y-auto p-4">
        <section className="max-w-xl space-y-3 rounded-xl border border-line bg-surface p-5">
          <p className="text-sm text-secondary">{description}</p>
          {children}
        </section>
      </div>
    </ModuleFrame>
  );
}

function AppearancePage() {
  const dark = useTheme((s) => s.dark);
  const setDark = useTheme((s) => s.setDark);
  return (
    <Page title="Giao diện" description="Chọn chế độ hiển thị. Lựa chọn được nhớ trên trình duyệt này.">
      <div className="flex gap-2">
        <Button variant={dark ? 'outline' : 'primary'} aria-pressed={!dark} iconStart={<Sun className="size-4" />} onClick={() => setDark(false)}>
          Sáng
        </Button>
        <Button variant={dark ? 'primary' : 'outline'} aria-pressed={dark} iconStart={<Moon className="size-4" />} onClick={() => setDark(true)}>
          Tối
        </Button>
      </div>
    </Page>
  );
}

function DataPage() {
  return (
    <Page title="Dữ liệu" description="Dữ liệu dự án được lưu trong database, qua API.">
      <p className="text-sm text-body">
        Nạp lại dữ liệu mẫu bằng lệnh trên máy chạy ứng dụng: <code>npm run db:seed -- --reset</code>.
      </p>
    </Page>
  );
}

export default function SettingsModule() {
  return (
    <Routes>
      <Route index element={<Navigate to="appearance" replace />} />
      <Route path="appearance" element={<AppearancePage />} />
      <Route path="data" element={<DataPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
