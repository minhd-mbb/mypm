import { Suspense, useEffect, type ComponentType } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { NotFoundPage } from '../shared/layout/NotFoundPage';
import { ShellContext } from '../shared/layout/ShellContext';
import { themeOf, useTheme } from '../shared/theme';
import { EmptyState } from '../shared/ui/EmptyState';
import { MindmapsStatus } from '../modules/mindmaps';
import { NotesStatus } from '../modules/notes';
import { ProjectsDbTarget, ProjectsLockBadge, ProjectsSheetGuard, ProjectsStatus } from '../modules/projects';
import { useSession } from '../shared/auth/session';
import { floatMessage } from '../shared/lib/floatMessage';
import { FloatMessages } from '../shared/ui/FloatMessages';
import { FooterNotice } from '../shared/ui/FooterNotice';
import { VersionFooter } from '../shared/ui/VersionFooter';
import { Account } from './auth/Account';
import { AuthGate } from './auth/AuthGate';
import { LoginPage } from './auth/LoginPage';
import { UserMenu } from './auth/UserMenu';
import { FeedbackButton } from './feedback/FeedbackButton';
import { DisplayControls } from './DisplayControls';
import { ErrorBoundary } from './ErrorBoundary';
import { canAccess, MODULES } from './modules';
import { NoModulesPage } from './NoModulesPage';
import { ModuleSwitcher } from './ModuleSwitcher';

/** Module có trạng thái lưu riêng; các màn còn lại dùng trạng thái của Dự án. */
const MODULE_STATUS: Record<string, ComponentType> = { mindmaps: MindmapsStatus, notes: NotesStatus };

const shell = {
  renderModuleMenu: (onNavigate: () => void) => (
    <>
      <ModuleSwitcher layout="list" onNavigate={onNavigate} />
      <DisplayControls layout="list" />
      <UserMenu layout="list" />
    </>
  ),
};

function Shell() {
  const theme = useTheme((s) => s.theme);
  const moduleId = useLocation().pathname.split('/')[1] ?? '';
  const signedIn = useSession((s) => s.status === 'in');
  const signedOut = useSession((s) => s.status === 'out');
  const user = useSession((s) => s.user);
  const allowed = MODULES.filter((module) => canAccess(module, user));

  const Status = MODULE_STATUS[moduleId];

  // Thông báo có thể chứa tên công việc: hết phiên thì bỏ hết.
  useEffect(() => {
    if (signedOut) floatMessage.clear();
  }, [signedOut]);

  useEffect(() => {
    const root = document.documentElement;
    const { dark } = themeOf(theme);
    root.classList.toggle('dark', dark);
    root.dataset.colorScheme = dark ? 'dark' : 'light';
    root.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const label = MODULES.find((m) => m.id === moduleId)?.label;
    document.title = label ? `${label} · MyPM` : 'MyPM';
  }, [moduleId]);

  return (
    <ShellContext.Provider value={shell}>
      <div className="flex h-full flex-col">
        <div className="flex min-h-0 flex-1">
          <AuthGate login={<LoginPage />}>
            <aside className="hidden w-16 shrink-0 flex-col items-center justify-between border-r border-line bg-surface pb-2 lg:flex">
              <ModuleSwitcher layout="rail" />
              <div className="flex flex-col items-center gap-2">
                <DisplayControls layout="rail" />
                <UserMenu layout="rail" />
              </div>
            </aside>
            <ErrorBoundary key={moduleId}>
              <Suspense fallback={<div className="flex-1"><EmptyState tone="loading" title="Đang tải…" /></div>}>
                <Routes>
                  {allowed.length === 0 ? (
                    <Route path="*" element={<NoModulesPage />} />
                  ) : (
                    <>
                      <Route index element={<Navigate to={`/${allowed[0].id}`} replace />} />
                      {allowed.map(({ id, Component }) => (
                        <Route key={id} path={`${id}/*`} element={<Component />} />
                      ))}
                      <Route path="*" element={<NotFoundPage />} />
                    </>
                  )}
                </Routes>
              </Suspense>
            </ErrorBoundary>
            <ProjectsSheetGuard />
          </AuthGate>
        </div>
        <VersionFooter
          info={signedIn ? <ProjectsDbTarget /> : undefined}
          action={signedIn ? <FeedbackButton /> : undefined}
          badge={signedIn ? <ProjectsLockBadge /> : undefined}
          notice={signedIn ? <FooterNotice /> : undefined}
          status={Status ? signedIn && <Status /> : <ProjectsStatus />}
        />
        <Account />
        <FloatMessages />
      </div>
    </ShellContext.Provider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
