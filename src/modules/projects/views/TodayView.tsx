import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { formatShort, todayIso } from '../../../shared/lib/dates';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { Tabs } from '../../../shared/ui/Tabs';
import { ChevronRight, ListTree } from '../../../shared/ui/icons';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { CheckInCell } from '../components/CheckInCell';
import { CheckInHistory } from '../components/CheckInHistory';
import { rowTone, StatusIcon, TypeBadge, UrgentFlag } from '../components/common';
import { ReorderHandle, type ReorderDragProps } from '../components/ReorderHandle';
import { StatusField } from '../components/StatusField';
import { RemoveToday, TodayChip } from '../components/TodayButton';
import { workingDaysLeft } from '../domain/holidays';
import { dropSlot, placeAmong, sameList, stepAmong } from '../domain/order';
import { todayOrder, urgentOrder } from '../domain/today';
import { pathTo, type Tree } from '../domain/tree';
import { isClosed, type Computed } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { useHolidayDates } from '../store/holidays';
import { useRightsOf } from '../store/rights';
import { useToday } from '../store/today';
import { buildSearch } from '../url';
import { useProjectsUi } from '../store/ui';
import { useCheckinToday } from '../store/useCheckinToday';
import { useShowInList } from './useShowInList';

const cardSelector = (id: string) => `li[data-item="${id}"]`;

/**
 * Hai tab card: việc đã đánh dấu Today (theo thứ tự ưu tiên riêng của người dùng) và việc đang Urgent (theo hạn).
 * Không phụ thuộc node đang chọn hay vùng khóa.
 */
export function TodayView({ tree }: { tree: Tree }) {
  const ids = useToday((s) => s.ids);
  const reorder = useToday((s) => s.reorder);
  const items = useData((s) => s.items);
  const { openDetail, scopeId, tab } = useProjectRoute();
  const urgent = tab === 'urgent';
  const shown = useMemo(() => todayOrder(ids, tree.byId), [ids, tree]);
  const urgentIds = useMemo(() => urgentOrder(Object.values(tree.byId)), [tree]);
  /** Các card của tab đang mở. */
  const listed = urgent ? urgentIds : shown;
  useCheckinToday();
  const holidays = useHolidayDates();
  const showInList = useShowInList();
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

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-3 pt-2">
        <div className="mx-auto max-w-[66.6rem]">
          <Tabs
            label="Nhóm việc"
            items={[
              { to: `/projects/today${buildSearch({ scopeId, itemId: null })}`, label: `Today (${shown.length})`, active: !urgent },
              {
                to: `/projects/today${buildSearch({ scopeId, itemId: null, tab: 'urgent' })}`,
                label: `Urgent (${urgentIds.length})`,
                active: urgent,
              },
            ]}
          />
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        {listed.length === 0 ? (
          <div className="min-w-0 flex-1">
            {urgent ? (
              <EmptyState title="Không có việc Urgent" description="Bật cờ Urgent ở Chi tiết một mục thì mục đó hiện ở đây." />
            ) : (
              <EmptyState
                title="Chưa có việc nào cho hôm nay"
                description="Mở Chi tiết một mục rồi bấm nút Today, hoặc kéo card vào cột Today ở Kanban."
              />
            )}
          </div>
        ) : (
          <div className="h-full flex-1 overflow-y-auto p-3">
            <ul aria-label={urgent ? 'Việc Urgent' : 'Việc hôm nay'} className="mx-auto max-w-[66.6rem] space-y-2">
              {listed.map((id) => (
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
                  onLocate={showInList}
                  holidays={holidays}
                  handle={
                    !urgent && groupOf(id).length > 1 ? (
                      <ReorderHandle
                        label={`Đổi thứ tự ${tree.byId[id].name}`}
                        onMove={(delta) => move(id, delta)}
                        dragProps={dragProps(id)}
                        className="pointer-coarse:inline-flex! pointer-coarse:size-8"
                      />
                    ) : null
                  }
                  action={
                    urgent ? (
                      <TodayChip id={id} name={tree.byId[id].name} />
                    ) : (
                      <RemoveToday id={id} name={tree.byId[id].name} />
                    )
                  }
                  dragging={drag?.id === id}
                  edge={urgent ? null : dropEdge(id)}
                />
              ))}
            </ul>
          </div>
        )}
        {historyNode && <CheckInHistory key={historyNode.id} node={historyNode} onClose={() => setHistoryFor(null)} />}
      </div>
    </div>
  );
}

interface CardProps {
  tree: Tree;
  node: Computed;
  path: string;
  onOpen: (id: string) => void;
  onHistory: (id: string) => void;
  onLocate: (id: string) => void;
  /** `null` khi đang tải: chưa hiện số ngày làm việc còn lại. */
  holidays: ReadonlySet<string> | null;
  handle: React.ReactNode;
  /** Nút cuối card: bỏ khỏi Today, hoặc bật tắt Today ở tab Urgent. */
  action: React.ReactNode;
  dragging: boolean;
  edge: 'top' | 'bottom' | null;
}

/** Card của một mục, dùng chung cho hai tab; cấp dưới mở ra dạng cây ngay trong card. */
function TodayCard({ tree, node, path, onOpen, onHistory, onLocate, holidays, handle, action, dragging, edge }: CardProps) {
  const rights = useRightsOf()(node.id);
  const expanded = useProjectsUi((s) => s.expanded);
  const setExpanded = useProjectsUi((s) => s.setExpanded);
  const hasChildren = node.childIds.length > 0;
  const open = (id: string) => expanded[`today:${id}`] === true;
  const toggle = (id: string) => setExpanded({ [`today:${id}`]: !open(id) });
  const tone = rowTone(node);
  const closed = isClosed(node.status);
  const today = todayIso();
  const left = !closed && node.end && holidays ? workingDaysLeft(today, node.end, holidays) : null;
  const overdue = !!node.end && node.end < today;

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
                className={`line-clamp-2 min-w-0 flex-1 cursor-pointer text-left break-words hover:underline ${childTone.name}`}
                title={child.name}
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

  // Ngày nằm ngoài khung card: hai bên; màn hình hẹp thì một dòng phía trên.
  return (
    <li data-item={node.id} className="grid grid-cols-2 items-start gap-x-2 gap-y-1 text-sm sm:grid-cols-[3rem_minmax(0,1fr)_5rem]">
      <Tooltip content="Ngày bắt đầu">
        <span data-start className="text-xs text-secondary tabular-nums sm:pt-4 sm:text-right">
          <span className="sr-only">Bắt đầu </span>
          {formatShort(node.start)}
        </span>
      </Tooltip>
      <div
        data-card
        className={`order-last col-span-2 min-w-0 sm:order-none sm:col-span-1 rounded-xl border border-line bg-surface ${tone.row} ${dragging ? 'opacity-50' : ''} ${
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
        <div className={`min-w-0 flex-1 basis-3/5 sm:basis-80 ${closed ? 'opacity-60' : ''}`}>
          <div className="flex min-w-0 items-center gap-2">
            <TypeBadge type={node.type} />
            <button
              type="button"
              className={`line-clamp-2 min-w-0 cursor-pointer text-left font-medium break-words hover:underline ${tone.name}`}
              title={node.name}
              onClick={() => onOpen(node.id)}
            >
              {node.name}
            </button>
            <Tooltip content="Xem trong Danh sách">
              <Button
                variant="icon"
                size="sm"
                className="size-6!"
                aria-label={`Xem trong Danh sách: ${node.name}`}
                onClick={() => onLocate(node.id)}
              >
                <ListTree className="size-4" aria-hidden />
              </Button>
            </Tooltip>
            <UrgentFlag node={node} />
          </div>
          {path && <p className="truncate text-xs text-secondary">{path}</p>}
        </div>
        <fieldset disabled={!rights.edit} className="contents">
          <StatusField node={node} compact />
        </fieldset>
        <CheckInCell node={node} onHistory={onHistory} labeled />
        {action}
      </div>
      {hasChildren && open(node.id) && <div className="border-t border-line py-1">{branch(node.childIds, 0)}</div>}
      </div>
      <span data-end className="text-right text-xs text-secondary tabular-nums sm:pt-4 sm:text-left">
        <span className="sr-only">Kết thúc </span>
        <Tooltip content="Ngày kết thúc">
          <span>{formatShort(node.end)}</span>
        </Tooltip>
        {left !== null && (
          <>
            {' '}
            <Tooltip content="Số ngày làm việc còn lại">
              <span className={overdue ? 'font-bold text-danger' : undefined}>
                ({left})<span className="sr-only"> ngày làm việc còn lại</span>
              </span>
            </Tooltip>
          </>
        )}
      </span>
    </li>
  );
}
