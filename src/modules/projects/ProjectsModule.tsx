import { CalendarDays, ChartGantt, ListTree, Network, type LucideIcon } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router';
import { ModuleFrame } from '../../shared/layout/ModuleFrame';
import { NotFoundPage } from '../../shared/layout/NotFoundPage';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import { CreatePanel } from './components/CreatePanel';
import { DetailPanel } from './components/DetailPanel';
import { Sidebar } from './components/Sidebar';
import { UndoToast } from './components/UndoToast';
import { clampScope, lockTree } from './domain/lock';
import { buildTree, pathTo } from './domain/tree';
import { useProjectRoute } from './routing';
import { useData } from './store/data';
import { useRole } from './store/rights';
import { useProjectsUi } from './store/ui';
import { useLock } from './store/useLock';
import { buildSearch, isViewKey, ROOT_PARENT, VIEW_KEYS, type ViewKey } from './url';
import { GanttView } from './views/GanttView';
import { ListView } from './views/ListView';

const CalendarView = lazy(() => import('./views/CalendarView'));
const MindmapView = lazy(() => import('./views/MindmapView'));

const VIEWS: Record<ViewKey, { label: string; icon: LucideIcon }> = {
  list: { label: 'Danh sách', icon: ListTree },
  calendar: { label: 'Lịch', icon: CalendarDays },
  gantt: { label: 'Gantt', icon: ChartGantt },
  mindmap: { label: 'Mindmap', icon: Network },
};

function ViewLinks({ placement }: { placement: 'header' | 'bottom' }) {
  const { viewPath } = useProjectRoute();
  const header = placement === 'header';
  return (
    <nav
      aria-label="Kiểu xem"
      className={
        header ? 'hidden rounded-lg bg-hover p-1 sm:flex' : 'flex shrink-0 border-t border-line bg-surface sm:hidden'
      }
    >
      {VIEW_KEYS.map((key) => {
        const { label, icon: Icon } = VIEWS[key];
        return (
          <NavLink
            key={key}
            to={viewPath(key)}
            aria-label={label}
            className={({ isActive }) =>
              header
                ? `flex items-center gap-1.5 rounded-md px-3 py-1 text-sm ${isActive ? 'bg-surface font-medium text-ink shadow-sm' : 'text-secondary'}`
                : `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'font-semibold text-link' : 'text-secondary'}`
            }
          >
            <Icon className={header ? 'size-4' : 'size-5'} />
            <span className={header ? 'hidden md:inline' : ''}>{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

function ViewPage() {
  const { view } = useParams();
  const location = useLocation();
  const items = useData((s) => s.items);
  // Cây đã sắp: mọi nơi đọc thứ tự các mục con từ đây nên cùng một thứ tự.
  const tree = useMemo(() => buildTree(items), [items]);
  const { scopeId, itemId, newParentId, setScope } = useProjectRoute();
  const setLastView = useProjectsUi((s) => s.setLastView);
  const setLastScope = useProjectsUi((s) => s.setLastScope);
  const role = useRole();
  const lockId = useLock();
  const shownTree = useMemo(() => lockTree(tree, lockId), [tree, lockId]);
  /** Đường dẫn của từng phạm vi đã xem, để biết cấp trên khi phạm vi bị xóa. */
  const trails = useRef<Record<string, string[]>>({});

  useEffect(() => {
    if (isViewKey(view)) setLastView(view);
  }, [view, setLastView]);

  useEffect(() => {
    if (isViewKey(view)) setLastScope(scopeId);
  }, [view, scopeId, setLastScope]);

  if (!isViewKey(view)) return <NotFoundPage />;

  // Phạm vi đang xem vừa bị xóa thì lên cấp trên gần nhất còn lại.
  if (scopeId) trails.current[scopeId] = pathTo(items, scopeId).map((p) => p.id);
  else {
    const wanted = new URLSearchParams(location.search).get('scope') ?? '';
    // Cũng gặp khi bấm Back về một phạm vi đã xóa.
    const trail = Object.hasOwn(trails.current, wanted) ? trails.current[wanted] : [];
    const alive = [...trail].reverse().find((id) => Object.hasOwn(items, id));
    if (alive) {
      return <Navigate to={{ pathname: location.pathname, search: buildSearch({ scopeId: alive, itemId: null }) }} replace />;
    }
  }

  // Lịch không áp dụng khóa phạm vi.
  const locked = view === 'calendar' ? null : lockId;
  const inside = (id: string) => !locked || (id !== ROOT_PARENT && clampScope(items, locked, id) === id);
  // Đưa URL về dạng chuẩn: bỏ tham số lạ, id không hợp lệ và những gì nằm ngoài vùng khóa.
  const search = buildSearch({
    scopeId: locked ? clampScope(items, locked, scopeId) : scopeId,
    itemId: itemId && inside(itemId) ? itemId : null,
    newParentId: newParentId && inside(newParentId) ? newParentId : undefined,
  });
  if (location.search !== search) {
    return <Navigate to={{ pathname: location.pathname, search }} replace state={location.state} />;
  }

  const trail = scopeId ? pathTo(items, scopeId) : [];
  // Đang khóa thì đường dẫn bắt đầu từ node khóa.
  const crumbs = locked ? trail.slice(trail.findIndex((p) => p.id === locked)) : trail;
  // Lịch là việc riêng của mỗi người nên không cần được gán.
  const unassigned = role !== 'superadmin' && view !== 'calendar' && Object.keys(items).length === 0;
  return (
    <ModuleFrame
      title="Dự án"
      sidebar={(onNavigate) => <Sidebar tree={tree} onNavigate={onNavigate} />}
      sidebarResizable
      heading={
        <nav aria-label="Phạm vi" className="flex min-w-0 items-center gap-1 text-sm">
          {crumbs.length === 0 && <span className="font-semibold">MyPM</span>}
          {crumbs.map((p, i) => {
            const last = i === crumbs.length - 1;
            return (
              <span key={p.id} className={`min-w-0 items-center gap-1 ${last ? 'flex' : 'hidden md:flex'}`}>
                {i > 0 && <span className="hidden text-muted md:inline">/</span>}
                <button
                  type="button"
                  className={`cursor-pointer truncate hover:underline ${last ? 'font-semibold' : 'text-secondary'}`}
                  onClick={() => setScope(p.id)}
                >
                  {p.name}
                </button>
              </span>
            );
          })}
        </nav>
      }
      actions={<ViewLinks placement="header" />}
      bottomNav={<ViewLinks placement="bottom" />}
    >
      <Suspense fallback={<EmptyState tone="loading" title="Đang tải…" />}>
        {unassigned && (
          <EmptyState
            title="Chưa được gán Space hoặc Project"
            description="Liên hệ quản trị để được cấp quyền."
          />
        )}
        {!unassigned && view === 'list' && <ListView key={scopeId ?? 'all'} tree={shownTree} />}
        {!unassigned && view === 'gantt' && <GanttView key={scopeId ?? 'all'} />}
        {view === 'calendar' && <CalendarView key={scopeId ?? 'all'} />}
        {!unassigned && view === 'mindmap' && <MindmapView key={scopeId ?? 'all'} tree={shownTree} />}
      </Suspense>
      <DetailPanel tree={tree} />
      <CreatePanel tree={tree} />
    </ModuleFrame>
  );
}

function DefaultView() {
  const { lastView, lastScope } = useProjectsUi.getState();
  const { search } = useLocation();
  const items = useData((s) => s.items);
  // Địa chỉ không kèm tham số thì mở lại phạm vi đã nhớ, nếu mục đó còn.
  const remembered = lastScope && Object.hasOwn(items, lastScope) ? lastScope : null;
  return (
    <Navigate
      to={{ pathname: lastView, search: search || buildSearch({ scopeId: remembered, itemId: null }) }}
      replace
    />
  );
}

export default function ProjectsModule() {
  const loadState = useData((s) => s.loadState);
  const load = useData((s) => s.load);

  useEffect(() => {
    if (useData.getState().loadState !== 'ready') void load();
  }, [load]);

  // Chưa có dữ liệu thì chưa dựng route: việc chuẩn hóa URL sẽ xóa mất phạm vi đang xem.
  if (loadState !== 'ready') {
    return (
      <div className="min-w-0 flex-1">
        {loadState === 'loading' ? (
          <EmptyState tone="loading" title="Đang tải…" />
        ) : (
          <EmptyState
            tone="error"
            title="Không tải được dữ liệu"
            description="Kiểm tra API và PostgreSQL đang chạy, rồi thử lại."
            action={<Button onClick={() => void load()}>Thử lại</Button>}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route index element={<DefaultView />} />
        <Route path=":view" element={<ViewPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <UndoToast />
    </>
  );
}
