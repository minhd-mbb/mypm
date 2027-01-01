import { Tooltip } from '../../shared/ui/Tooltip';
import { CalendarDays, ChartGantt, ListTree, Network, Repeat, SquareKanban, Sun, Table, type AppIcon } from '../../shared/ui/icons';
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
import { useToday } from './store/today';
import { useProjectsUi } from './store/ui';
import { useLock } from './store/useLock';
import { buildSearch, isViewKey, ROOT_PARENT, VIEW_KEYS, type ViewKey } from './url';
import { GanttView } from './views/GanttView';
import { KanbanView } from './views/KanbanView';
import { SheetView } from './views/SheetView';
import { TodayView } from './views/TodayView';
import { ListView } from './views/ListView';

const CalendarView = lazy(() => import('./views/CalendarView'));
const RecurringView = lazy(() => import('./views/RecurringView'));
const MindmapView = lazy(() => import('./views/MindmapView'));

const VIEWS: Record<ViewKey, { label: string; icon: AppIcon }> = {
  today: { label: 'Today', icon: Sun },
  list: { label: 'Danh sách', icon: ListTree },
  calendar: { label: 'Calendar', icon: CalendarDays },
  recurring: { label: 'Recurring', icon: Repeat },
  gantt: { label: 'Gantt', icon: ChartGantt },
  kanban: { label: 'Kanban', icon: SquareKanban },
  excel: { label: 'Excel', icon: Table },
  mindmap: { label: 'Mindmap', icon: Network },
};

function ViewLinks({ placement }: { placement: 'header' | 'bottom' }) {
  const { viewPath } = useProjectRoute();
  const header = placement === 'header';
  return (
    <nav
      aria-label="Kiểu xem"
      className={
        header ? 'hidden gap-1.5 rounded-full bg-hover p-1 sm:flex' : 'flex shrink-0 overflow-x-auto border-t border-line bg-surface sm:hidden'
      }
    >
      {VIEW_KEYS.map((key) => {
        const { label, icon: Icon } = VIEWS[key];
        const link = (
          <NavLink
            key={key}
            to={viewPath(key)}
            aria-label={label}
            // Chuỗi, không phải hàm: Tooltip ghép `className` thành chữ. View đang mở nhận `aria-current`.
            className={
              header
                ? 'flex size-9 items-center justify-center rounded-full text-secondary hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:text-ink aria-[current=page]:shadow-sm pointer-coarse:size-11'
                : 'flex min-w-16 flex-1 flex-col items-center gap-0.5 py-2 text-[11px] whitespace-nowrap text-secondary aria-[current=page]:font-semibold aria-[current=page]:text-link'
            }
          >
            <Icon className="size-5" weight={header ? 'bold' : 'regular'} />
            {/* Thanh dưới (cảm ứng, không có hover) giữ chữ dưới icon. */}
            {!header && <span>{label}</span>}
          </NavLink>
        );
        return header ? (
          <Tooltip key={key} content={label} side="left">
            {link}
          </Tooltip>
        ) : (
          link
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
  const { scopeId, itemId, newParentId, tab, setScope } = useProjectRoute();
  const setLastView = useProjectsUi((s) => s.setLastView);
  const setLastScope = useProjectsUi((s) => s.setLastScope);
  const role = useRole();
  const lockId = useLock();
  const todayIds = useToday((s) => s.ids);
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

  // Recurring và Today không áp dụng khóa phạm vi.
  const locked = view === 'recurring' || view === 'today' ? null : lockId;
  const inside = (id: string) => !locked || (id !== ROOT_PARENT && clampScope(items, locked, id) === id);
  // Đưa URL về dạng chuẩn: bỏ tham số lạ, id không hợp lệ và những gì nằm ngoài vùng khóa.
  const search = buildSearch({
    scopeId: locked ? clampScope(items, locked, scopeId) : scopeId,
    // Mục đánh dấu Today mở được dù ngoài vùng khóa (cột Today ở Kanban).
    itemId: itemId && (inside(itemId) || todayIds.includes(itemId)) ? itemId : null,
    newParentId: newParentId && inside(newParentId) ? newParentId : undefined,
    tab: view === 'today' ? tab : undefined,
  });
  if (location.search !== search) {
    return <Navigate to={{ pathname: location.pathname, search }} replace state={location.state} />;
  }

  const trail = scopeId ? pathTo(items, scopeId) : [];
  // Đang khóa thì đường dẫn bắt đầu từ node khóa.
  const crumbs = locked ? trail.slice(trail.findIndex((p) => p.id === locked)) : trail;
  // Việc lặp lại là việc riêng của mỗi người nên không cần được gán.
  const unassigned = role !== 'superadmin' && view !== 'recurring' && Object.keys(items).length === 0;
  return (
    <ModuleFrame
      title="Dự án"
      sidebar={(onNavigate) => <Sidebar tree={tree} onNavigate={onNavigate} />}
      sidebarResizable
      heading={
        <>
          <h1 className="sr-only">{`Dự án: ${VIEWS[view].label}`}</h1>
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
        </>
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
        {!unassigned && view === 'today' && <TodayView tree={tree} />}
        {!unassigned && view === 'list' && <ListView key={scopeId ?? 'all'} tree={shownTree} />}
        {!unassigned && view === 'gantt' && <GanttView key={scopeId ?? 'all'} />}
        {!unassigned && view === 'kanban' && <KanbanView key={scopeId ?? 'all'} tree={shownTree} allTree={tree} />}
        {!unassigned && view === 'excel' && <SheetView />}
        {!unassigned && view === 'calendar' && <CalendarView key={scopeId ?? 'all'} tree={shownTree} />}
        {view === 'recurring' && <RecurringView key={scopeId ?? 'all'} />}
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
  const loadToday = useToday((s) => s.load);

  useEffect(() => {
    void loadToday();
  }, [loadToday]);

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
