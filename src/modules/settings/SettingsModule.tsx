import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useSession } from '../../shared/auth/session';
import { NotFoundPage } from '../../shared/layout/NotFoundPage';
import { THEMES, useTheme } from '../../shared/theme';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import { THEME_ICONS } from '../../shared/ui/themeIcons';
import { SettingsFrame } from './components/SettingsFrame';

const UsersRoutes = lazy(() => import('./views/UsersRoutes'));
const HolidaysPage = lazy(() => import('./views/HolidaysPage').then((m) => ({ default: m.HolidaysPage })));

function Page({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <SettingsFrame title={title}>
      <section className="max-w-xl space-y-3 rounded-xl border border-line bg-surface p-5">
        <p className="text-sm text-secondary">{description}</p>
        {children}
      </section>
    </SettingsFrame>
  );
}

function AppearancePage() {
  const theme = useTheme((s) => s.theme);
  const setTheme = useTheme((s) => s.setTheme);
  return (
    <Page title="Giao diện" description="Chọn chế độ hiển thị. Lựa chọn được nhớ trên trình duyệt này.">
      <div className="flex flex-wrap gap-2">
        {THEMES.map(({ id, label }) => {
          const Icon = THEME_ICONS[id];
          return (
            <Button
              key={id}
              variant={theme === id ? 'primary' : 'outline'}
              aria-pressed={theme === id}
              iconStart={<Icon className="size-4" />}
              onClick={() => setTheme(id)}
            >
              {label}
            </Button>
          );
        })}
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
  // Chỉ ẩn giao diện; API tự chặn người không phải Superadmin.
  const superadmin = useSession((s) => s.user?.role === 'superadmin');
  return (
    <Routes>
      <Route index element={<Navigate to="appearance" replace />} />
      <Route path="appearance" element={<AppearancePage />} />
      <Route path="data" element={<DataPage />} />
      {superadmin && (
        <Route
          path="holidays"
          element={
            <Suspense
              fallback={
                <div className="flex-1">
                  <EmptyState tone="loading" title="Đang tải…" />
                </div>
              }
            >
              <HolidaysPage />
            </Suspense>
          }
        />
      )}
      {superadmin && (
        <Route
          path="users/*"
          element={
            <Suspense
              fallback={
                <div className="flex-1">
                  <EmptyState tone="loading" title="Đang tải…" />
                </div>
              }
            >
              <UsersRoutes />
            </Suspense>
          }
        />
      )}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
