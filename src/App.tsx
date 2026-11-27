import { CalendarDays, ChartGantt, ListTree, Menu, Moon, Network, Sun } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { DetailPanel } from './components/DetailPanel';
import { Sidebar } from './components/Sidebar';
import { buildTree, pathTo } from './domain/tree';
import { useData } from './store/data';
import { useUi, type ViewKey } from './store/ui';
import { GanttView } from './views/GanttView';
import { ListView } from './views/ListView';

const CalendarView = lazy(() => import('./views/CalendarView'));
const MindmapView = lazy(() => import('./views/MindmapView'));

const VIEWS: { key: ViewKey; label: string; icon: typeof ListTree }[] = [
  { key: 'list', label: 'Danh sách', icon: ListTree },
  { key: 'calendar', label: 'Lịch tháng', icon: CalendarDays },
  { key: 'gantt', label: 'Gantt', icon: ChartGantt },
  { key: 'mindmap', label: 'Mindmap', icon: Network },
];

export default function App() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  const { view, setView, scopeId, setScope, dark, toggleDark } = useUi();
  const [menuOpen, setMenuOpen] = useState(false);
  const scope = scopeId && items[scopeId] ? scopeId : null;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.dataset.colorScheme = dark ? 'dark' : 'light';
  }, [dark]);

  return (
    <div className="flex h-full">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        <Sidebar tree={tree} onNavigate={() => {}} />
      </aside>
      {menuOpen && (
        <div className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={() => setMenuOpen(false)}>
          <aside
            className="h-full w-72 max-w-[85%] bg-white shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <Sidebar tree={tree} onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 dark:border-slate-800 dark:bg-slate-900">
          <button type="button" className="icon-btn lg:hidden!" aria-label="Mở menu" onClick={() => setMenuOpen(true)}>
            <Menu className="size-5" />
          </button>
          <nav aria-label="Phạm vi" className="flex min-w-0 flex-1 items-center gap-1 text-sm">
            {scope ? (
              pathTo(items, scope).map((p, i, all) => {
                const last = i === all.length - 1;
                return (
                  <span key={p.id} className={`min-w-0 items-center gap-1 ${last ? 'flex' : 'hidden md:flex'}`}>
                    {i > 0 && <span className="hidden text-slate-400 md:inline">/</span>}
                    <button
                      type="button"
                      className={`cursor-pointer truncate hover:underline ${last ? 'font-semibold' : 'text-slate-500'}`}
                      onClick={() => setScope(p.id)}
                    >
                      {p.name}
                    </button>
                  </span>
                );
              })
            ) : (
              <span className="font-semibold">Tất cả</span>
            )}
          </nav>
          <div role="tablist" className="hidden rounded-lg bg-slate-100 p-1 sm:flex dark:bg-slate-800">
            {VIEWS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={view === key}
                title={label}
                className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-sm ${
                  view === key ? 'bg-white font-medium shadow-sm dark:bg-slate-950' : 'text-slate-500 dark:text-slate-400'
                }`}
                onClick={() => setView(key)}
              >
                <Icon className="size-4" />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </div>
          <button type="button" className="icon-btn" aria-label={dark ? 'Chế độ sáng' : 'Chế độ tối'} onClick={toggleDark}>
            {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
        </header>

        <main className="min-h-0 flex-1">
          <Suspense fallback={<p className="p-4 text-sm text-slate-500">Đang tải…</p>}>
            {view === 'list' && <ListView tree={tree} />}
            {view === 'gantt' && <GanttView key={scope ?? 'all'} />}
            {view === 'calendar' && <CalendarView key={scope ?? 'all'} tree={tree} />}
            {view === 'mindmap' && <MindmapView key={scope ?? 'all'} tree={tree} />}
          </Suspense>
        </main>

        <nav className="flex shrink-0 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden dark:border-slate-800 dark:bg-slate-900">
          {VIEWS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-current={view === key}
              className={`flex flex-1 cursor-pointer flex-col items-center gap-0.5 py-2 text-[11px] ${
                view === key ? 'font-semibold text-indigo-600 dark:text-indigo-400' : 'text-slate-500'
              }`}
              onClick={() => setView(key)}
            >
              <Icon className="size-5" />
              {label}
            </button>
          ))}
        </nav>
      </div>
      <DetailPanel tree={tree} />
    </div>
  );
}
