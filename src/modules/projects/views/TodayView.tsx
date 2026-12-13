import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { formatShort } from '../../../shared/lib/dates';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ChevronRight } from '../../../shared/ui/icons';
import { CheckInCell } from '../components/CheckInCell';
import { CheckInHistory } from '../components/CheckInHistory';
import { rowTone, StatusIcon, TypeBadge, UrgentFlag } from '../components/common';
import { ReorderHandle, type ReorderDragProps } from '../components/ReorderHandle';
import { StatusField } from '../components/StatusField';
import { RemoveToday } from '../components/TodayButton';
import { dropSlot, placeAmong, sameList, stepAmong } from '../domain/order';
import { todayOrder } from '../domain/today';
import { pathTo, type Tree } from '../domain/tree';
import { isClosed, type Computed } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { useRightsOf } from '../store/rights';
import { useToday } from '../store/today';
import { useProjectsUi } from '../store/ui';
import { useCheckinToday } from '../store/useCheckinToday';

const cardSelector = (id: string) => `li[data-item="${id}"]`;

/** Việc đã đánh dấu Today, theo thứ tự ưu tiên riêng của người dùng; không phụ thuộc node đang chọn hay vùng khóa. */
export function TodayView({ tree }: { tree: Tree }) {
  const ids = useToday((s) => s.ids);
  const reorder = useToday((s) => s.reorder);
  const items = useData((s) => s.items);
  const { openDetail } = useProjectRoute();
  const shown = useMemo(() => todayOrder(ids, tree.byId), [ids, tree]);
  useCheckinToday();
  /** Mục đang xem lịch sử check-in. */
  const [historyFor, setHistoryFor] = useState<string | null>(null);
  const historyNode = historyFor ? tree.byId[historyFor] : undefined;

  /** Mục chưa xong và mục đã xong xếp riêng: chỉ đổi chỗ trong cùng nhóm. */
  const groupOf = (id: string) => shown.filter((other) => isClosed(tree.byId[other].status) === isClosed(tree.byId[id].status));
  const save = (next: readonly string[]) => {
    if (!sameList(next, shown)) void reorder(next);
  };

  const [drag, setDrag] = useState<{ id: string; beforeId: string | null } | null>(null);
  /** Mục đang kéo; `null` sau Esc hoặc khi thả. */
  const active = useRef<string | null>(null);
  const stop = () => {
    active.current = null;
    setDrag(null);
  };
  useEffect(() => {
    if (!drag) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && stop();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drag]);

  const slotAt = (id: string, pointerY: number) =>
    dropSlot(
      groupOf(id)
        .filter((other) => other !== id)
        .flatMap((other) => {
          const rect = document.querySelector(cardSelector(other))?.getBoundingClientRect();
          return rect ? [{ id: other, y: rect.top + rect.height / 2 }] : [];
        }),
      pointerY,
    );

  const dragProps = (id: string): ReorderDragProps => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      active.current = id;
      setDrag({ id, beforeId: slotAt(id, e.clientY) });
    },
    onPointerMove: (e) => {
      if (active.current !== id) return;
      const beforeId = slotAt(id, e.clientY);
      setDrag((current) => (current && current.beforeId !== beforeId ? { id, beforeId } : current));
    },
    onPointerUp: (e) => {
      if (active.current !== id) return;
      const beforeId = slotAt(id, e.clientY);
      stop();
      save(placeAmong(shown, groupOf(id), id, beforeId));
    },
    onPointerCancel: stop,
  });

  const move = (id: string, delta: -1 | 1) => {
    const next = stepAmong(shown, groupOf(id), id, delta);
    if (sameList(next, shown)) return;
    save(next);
    floatMessage.show({ content: `Đã dời “${tree.byId[id].name}” ${delta < 0 ? 'lên trên' : 'xuống dưới'}`, highlight: 'success', timeout: 5 });
  };

  /** Vạch chỗ thả của một card. */
  const dropEdge = (id: string): 'top' | 'bottom' | null => {
    if (!drag || id === drag.id) return null;
    if (drag.beforeId !== null) return drag.beforeId === id ? 'top' : null;
    return groupOf(drag.id).filter((other) => other !== drag.id).at(-1) === id ? 'bottom' : null;
  };

  if (shown.length === 0) {
    return (
      <EmptyState
        title="Chưa có việc nào cho hôm nay"
        description="Mở Chi tiết một mục rồi bấm nút Today, hoặc kéo card vào cột Today ở Kanban."
      />
    );
  }
  return (
    <div className="flex h-full min-h-0">
      <div className="h-full flex-1 overflow-y-auto p-3">
        <ul aria-label="Việc hôm nay" className="mx-auto max-w-3xl space-y-2">
          {shown.map((id) => (
            <TodayCard
              key={id}
              tree={tree}
              node={tree.byId[id]}
              path={pathTo(items, id)
                .slice(0, -1)
                .map((p) => p.name)
                .join(' / ')}
              onOpen={openDetail}
              onHistory={setHistoryFor}
              handle={
                groupOf(id).length > 1 ? (
                  <ReorderHandle
                    label={`Đổi thứ tự ${tree.byId[id].name}`}
                    onMove={(delta) => move(id, delta)}
                    dragProps={dragProps(id)}
                    className="pointer-coarse:inline-flex! pointer-coarse:size-8"
                  />
                ) : null
              }
              dragging={drag?.id === id}
              edge={dropEdge(id)}
            />
          ))}
        </ul>
      </div>
      {historyNode && <CheckInHistory key={historyNode.id} node={historyNode} onClose={() => setHistoryFor(null)} />}
    </div>
  );
}

interface CardProps {
  tree: Tree;
  node: Computed;
  path: string;
  onOpen: (id: string) => void;
  onHistory: (id: string) => void;
  handle: React.ReactNode;
  dragging: boolean;
  edge: 'top' | 'bottom' | null;
}

/** Card của một mục được gắn Today; cấp dưới mở ra dạng cây ngay trong card. */
function TodayCard({ tree, node, path, onOpen, onHistory, handle, dragging, edge }: CardProps) {
  const rights = useRightsOf()(node.id);
  const expanded = useProjectsUi((s) => s.expanded);
  const setExpanded = useProjectsUi((s) => s.setExpanded);
  const hasChildren = node.childIds.length > 0;
  const open = (id: string) => expanded[`today:${id}`] === true;
  const toggle = (id: string) => setExpanded({ [`today:${id}`]: !open(id) });
  const tone = rowTone(node);
  const closed = isClosed(node.status);

  const arrow = (item: Computed) =>
    item.childIds.length > 0 ? (
      <button
        type="button"
        aria-label="Cấp dưới"
        aria-expanded={open(item.id)}
        className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-ink/8"
        onClick={() => toggle(item.id)}
      >
        <ChevronRight className={`size-4 transition-transform ${open(item.id) ? 'rotate-90' : ''}`} />
      </button>
    ) : (
      <span aria-hidden className="size-6 shrink-0" />
    );

  const branch = (ids: readonly string[], depth: number) => (
    <ul>
      {ids.map((id) => {
        const child = tree.byId[id];
        const childTone = rowTone(child);
        return (
          <li key={id} data-sub={id}>
            <div className={`group flex items-center gap-2 py-1 pr-3 ${childTone.row}`} style={{ paddingLeft: depth * 20 + 12 }}>
              {arrow(child)}
              <span className="hidden sm:inline-flex">
                <TypeBadge type={child.type} />
              </span>
              <StatusIcon status={child.status} />
              <button
                type="button"
                className={`min-w-0 flex-1 cursor-pointer truncate text-left hover:underline ${childTone.name}`}
                onClick={() => onOpen(id)}
              >
                {child.name}
              </button>
              <UrgentFlag node={child} compact />
              <CheckInCell node={child} onHistory={onHistory} alwaysShown />
            </div>
            {open(id) && child.childIds.length > 0 && branch(child.childIds, depth + 1)}
          </li>
        );
      })}
    </ul>
  );

  return (
    <li
      data-item={node.id}
      className={`rounded-xl border border-line bg-surface text-sm ${tone.row} ${dragging ? 'opacity-50' : ''} ${
        edge === 'top' ? 'shadow-[0_-3px_0_0_var(--color-primary)]' : ''
      } ${edge === 'bottom' ? 'shadow-[0_3px_0_0_var(--color-primary)]' : ''}`}
    >
      {/* Bấm chỗ trống ở đầu card để mở, đóng cấp dưới; bàn phím dùng nút mũi tên. */}
      <div
        data-card-head
        className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 ${hasChildren ? 'cursor-pointer' : ''}`}
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (!hasChildren || !e.currentTarget.contains(target)) return;
          if (!target.closest('button, select, input, a, label, fieldset')) toggle(node.id);
        }}
      >
        {handle}
        {arrow(node)}
        <div className={`min-w-0 flex-1 basis-3/5 sm:basis-40 ${closed ? 'opacity-60' : ''}`}>
          <div className="flex min-w-0 items-center gap-2">
            <TypeBadge type={node.type} />
            <button
              type="button"
              className={`cursor-pointer truncate text-left font-medium hover:underline ${tone.name}`}
              onClick={() => onOpen(node.id)}
            >
              {node.name}
            </button>
            <UrgentFlag node={node} />
          </div>
          {path && <p className="truncate text-xs text-secondary">{path}</p>}
        </div>
        <fieldset disabled={!rights.edit} className="contents">
          <StatusField node={node} />
        </fieldset>
        <span className="w-14 text-right text-xs text-secondary tabular-nums">{node.end ? formatShort(node.end) : '—'}</span>
        <CheckInCell node={node} onHistory={onHistory} labeled />
        <RemoveToday id={node.id} name={node.name} />
      </div>
      {hasChildren && open(node.id) && <div className="border-t border-line py-1">{branch(node.childIds, 0)}</div>}
    </li>
  );
}
