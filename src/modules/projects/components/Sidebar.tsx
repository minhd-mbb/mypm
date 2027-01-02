import { Layers, Lock, LockOpen } from '../../../shared/ui/icons';
import { useId, useMemo, type ReactNode } from 'react';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { openCounts, openLeaves } from '../domain/dueRules';
import type { Tree } from '../domain/tree';
import { TreeGuides } from '../../../shared/ui/TreeGuides';
import { useProjectRoute } from '../routing';
import { useProjectsUi } from '../store/ui';
import { useLock } from '../store/useLock';
import { AddSpaceButton } from './AddButton';

const ICON: Record<string, string> = {
  space: 'bg-violet-500',
  project: 'bg-sky-500',
  epic: 'bg-fuchsia-500',
  task: 'bg-amber-500',
};

interface ScopeTreeProps {
  tree: Tree;
  /** Node đang chọn; `null` là tất cả. */
  scopeId: string | null;
  onPick: (id: string | null) => void;
  /** Nút phụ cạnh hàng gốc. */
  action?: ReactNode;
  /** Hiện cây đầy đủ dù đang khóa (màn Lịch). */
  full?: boolean;
  /** Mở được tới Task (Kanban, để bảng hiện Subtask). */
  toTask?: boolean;
}

/** Cây chọn phạm vi (MyPM → Space → Project → Epic, `toTask` thêm Task). Nơi gọi giữ node đang chọn. */
export function ScopeTree({ tree, scopeId, onPick: pick, action, full = false, toTask = false }: ScopeTreeProps) {
  const open = useProjectsUi((s) => s.sidebarOpen);
  const setOpen = useProjectsUi((s) => s.setSidebarOpen);
  const lockId = useLock();
  const setLock = useProjectsUi((s) => s.setLock);
  /** Số việc đang mở dưới mỗi node, và của cả cây. */
  const counts = useMemo(() => openCounts(tree), [tree]);
  const total = useMemo(() => openLeaves(tree, null).length, [tree]);
  const countId = useId();

  /** Số ở cuối dòng: chữ số cho mắt, cả câu là mô tả của nút (tên nút vẫn là tên node). */
  const countOf = (id: string, count: number | undefined) =>
    count ? (
      <span id={`${countId}${id}`} aria-hidden className="ml-auto shrink-0 pl-1 text-xs font-normal text-muted tabular-nums">
        {`${count} `}
        <span className="sr-only">việc đang mở</span>
      </span>
    ) : null;
  const describedBy = (id: string, count: number | undefined) => (count ? `${countId}${id}` : undefined);

  /** Cây chỉ còn nhánh bị khóa. */
  const narrowed = !full && lockId !== null && !!tree.byId[lockId];

  // Khóa node thì xem luôn node đó; mở khóa giữ node đang chọn.
  const toggleLock = (id: string) => {
    if (lockId === id) {
      setLock(null);
      return;
    }
    setLock(id);
    pick(id);
    floatMessage.show({ content: `Đã lock tại node ${tree.byId[id].name}`, highlight: 'info', timeout: 5 });
  };

  const itemClass = (active: boolean) =>
    `flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${
      active
        ? 'bg-selected font-medium text-selected-ink'
        : 'hover:bg-hover'
    }`;

  /** Cấp trên của node đang chọn, mở sẵn để thấy node đó trên cây sâu tới Task. */
  const above = new Set<string>();
  if (toTask) {
    for (let id = scopeId ? tree.byId[scopeId]?.parentId : null; id; id = tree.byId[id]?.parentId ?? null) above.add(id);
  }

  // Thanh bên hiện đến cấp Epic; Kanban, Calendar và Folder mode đến cấp Task.
  const renderNode = (id: string, depth: number, rails: boolean[] = [], last = true) => {
    const node = tree.byId[id];
    const expandable = node.type !== (toTask ? 'task' : 'epic') && node.childIds.length > 0;
    // Mặc định mở đến Project: Project, Epic đóng. Node đang khóa thì mở.
    const isOpen = expandable && (open[id] ?? (node.type === 'space' || id === lockId || above.has(id)));
    const locked = lockId === id;
    const lockLabel = `${locked ? 'Mở lock' : 'Lock'} tại node ${node.name}`;
    const LockIcon = locked ? LockOpen : Lock;
    return (
      <li key={id}>
        <div className="group/node relative flex items-center">
          <TreeGuides
            depth={depth}
            rails={rails}
            last={last}
            open={expandable ? isOpen : undefined}
            onToggle={() => setOpen(id, !isOpen)}
            label={node.name}
          />
          <button
            type="button"
            aria-describedby={describedBy(id, counts[id])}
            className={itemClass(scopeId === id)}
            onClick={() => pick(id)}
          >
            <span className={`size-2 shrink-0 rounded-sm ${ICON[node.type]}`} />
            <span className="truncate">{node.name}</span>
            {countOf(id, counts[id])}
          </button>
          {node.type === 'task' ? (
            // Task không lock được; giữ chỗ để tên thẳng cột.
            <span aria-hidden className="ml-0.5 size-7 shrink-0" />
          ) : (
            <Tooltip content={lockLabel}>
              <button
                type="button"
                aria-label={lockLabel}
                // Cảm ứng không có hover: chỉ node đang chọn hiện nút và bấm được.
                className={`ml-0.5 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-secondary opacity-0 group-hover/node:opacity-100 hover:bg-hover focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${
                  scopeId === id ? 'pointer-coarse:opacity-100' : 'pointer-coarse:pointer-events-none'
                }`}
                onClick={() => toggleLock(id)}
              >
                <LockIcon className="size-4" aria-hidden />
              </button>
            </Tooltip>
          )}
        </div>
        {isOpen && (
          <ul>
            {node.childIds.map((c, i) =>
              renderNode(c, depth + 1, depth > 0 ? [...rails, !last] : [], i === node.childIds.length - 1),
            )}
          </ul>
        )}
      </li>
    );
  };

  return (
    <nav aria-label="Phạm vi dự án" className="p-2">
      {!narrowed && (
        <div className="group flex items-center gap-1">
          <button
            type="button"
            aria-describedby={describedBy('', total)}
            className={itemClass(scopeId === null)}
            onClick={() => pick(null)}
          >
            <Layers className="size-4" /> MyPM
            {countOf('', total)}
          </button>
          {action}
        </div>
      )}
      <ul className="mt-1">{(narrowed ? [lockId] : tree.rootIds).map((id) => renderNode(id, 0))}</ul>
    </nav>
  );
}

/** Thanh bên của module Dự án: phạm vi nằm trên URL của module. */
export function Sidebar({ tree, onNavigate }: { tree: Tree; onNavigate: () => void }) {
  const { view, scopeId, setScope } = useProjectRoute();
  const folder = useProjectsUi((s) => s.folder);
  return (
    <ScopeTree
      tree={tree}
      scopeId={scopeId}
      onPick={(id) => {
        setScope(id);
        onNavigate();
      }}
      action={<AddSpaceButton onOpen={onNavigate} />}
      full={view === 'recurring'}
      toTask={view === 'kanban' || view === 'calendar' || (view === 'list' && folder)}
    />
  );
}
