import { Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { NotFoundPage } from '../shared/layout/NotFoundPage';
import { ShellContext } from '../shared/layout/ShellContext';
import { useTheme } from '../shared/theme';
import { EmptyState } from '../shared/ui/EmptyState';
import { ProjectsDbTarget, ProjectsStatus } from '../modules/projects';
import { VersionFooter } from '../shared/ui/VersionFooter';
import { ErrorBoundary } from './ErrorBoundary';
import { canAccess, MODULES } from './modules';
import { ModuleSwitcher } from './ModuleSwitcher';

const shell = {
  renderModuleMenu: (onNavigate: () => void) => <ModuleSwitcher layout="list" onNavigate={onNavigate} />,
};

function Shell() {
  const dark = useTheme((s) => s.dark);
  const moduleId = useLocation().pathname.split('/')[1] ?? '';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.dataset.colorScheme = dark ? 'dark' : 'light';
  }, [dark]);

  useEffect(() => {
    const label = MODULES.find((m) => m.id === moduleId)?.label;
    document.title = label ? `${label} · MyPM` : 'MyPM';
  }, [moduleId]);

  return (
    <ShellContext.Provider value={shell}>
      <div className="flex h-full flex-col">
        <div className="flex min-h-0 flex-1">
          <aside className="hidden w-16 shrink-0 border-r border-line bg-surface lg:block">
            <ModuleSwitcher layout="rail" />
          </aside>
          <ErrorBoundary key={moduleId}>
            <Suspense fallback={<div className="flex-1"><EmptyState tone="loading" title="Đang tải…" /></div>}>
              <Routes>
                <Route index element={<Navigate to={`/${MODULES[0].id}`} replace />} />
                {MODULES.filter(canAccess).map(({ id, Component }) => (
                  <Route key={id} path={`${id}/*`} element={<Component />} />
                ))}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </div>
        <VersionFooter status={<ProjectsStatus />} info={<ProjectsDbTarget />} />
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
