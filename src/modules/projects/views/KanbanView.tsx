import { toCssPx } from '../../../shared/lib/display';
import { GripVertical, Sun } from '../../../shared/ui/icons';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatShort } from '../../../shared/lib/dates';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { rowTone, StatusIcon, StatusLegend, StatusPill, TypeBadge, UrgentFlag } from '../components/common';
import { FilterArea } from '../components/FilterArea';
import { PathBar } from '../components/PathBar';
import { RemoveToday } from '../components/TodayButton';
import { useStatusChanger } from '../components/useStatusChange';
import { dropSlot, placeAmong, sameList, stepAmong } from '../domain/order';
import { progressPercent, type Tree } from '../domain/tree';
import { isClosed, STATUS_LABEL, TYPE_LABEL, type Computed, type Status } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useData } from '../store/data';
import { todayOrder } from '../domain/today';
import { useToday } from '../store/today';
import { useFlip } from './useFlip';
import { useOutline } from './useOutline';

const COLUMNS: readonly Status[] = ['todo', 'in_progress', 'pending', 'done', 'cancelled'];
/** Con trỏ đi quá khoảng này mới coi là kéo. */
const DRAG_START = 5;
/** Bề rộng tối thiểu của cột đang mở và cột đang thu (px). */
const OPEN_WIDTH = 144;
const SHUT_WIDTH = 44;

/** Nơi thả được: cột trạng thái, hoặc cột Today. */
type Target = Status | 'today';

interface Drag {
  id: string;
  dx: number;
  dy: number;
  /** Cột dưới con trỏ; `null` là ngoài bảng. */
  over: Target | null;
  /** Card đứng ngay sau chỗ thả, chỉ dùng khi thả trong cột cũ. */
  beforeId: string | null;
}

/** `tree` theo vùng khóa; `allTree` để cột Today có cả mục nằm ngoài. */
export function KanbanView({ tree, allTree }: { tree: Tree; allTree: Tree }) {
  const todayIds = useToday((s) => s.ids);
  const toggleToday = useToday((s) => s.toggle);
  const marked = todayOrder(todayIds, allTree.byId);
  const { scopeId, itemId, openDetail } = useProjectRoute();
  const { visibleRoots, childrenOf, empty } = useOutline('kanban', tree, 'task');
  const reorder = useData((s) => s.reorder);
  const { allowedFor, choose, dialog } = useStatusChanger();

  const cards = scopeId && tree.byId[scopeId] ? childrenOf(scopeId) : visibleRoots;
  const inColumn = (status: Status) => cards.filter((id) => tree.byId[id].status === status);
  const childless = !!scopeId && tree.byId[scopeId]?.childIds.length === 0;
  // Nói rõ card đang là cấp nào: ở MyPM chỉ thấy Space, dễ tưởng thiếu việc.
  const levels = [...new Set(cards.map((id) => TYPE_LABEL[tree.byId[id].type]))].join(', ');
  const deeper = cards.some((id) => tree.byId[id].childIds.length > 0);

  const board = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: string; x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  useFlip(board, drag?.id ?? null);

  // Cột mở, thu giữa lúc kéo làm chỗ gốc của card dời đi: bù lại để card vẫn theo con trỏ.
  useLayoutEffect(() => {
    const start = press.current;
    const el = drag && board.current?.querySelector<HTMLElement>(`[data-card="${drag.id}"]`);
    if (!el || !start) return;
    el.style.translate = `${start.left - el.offsetLeft}px ${start.top - el.offsetTop}px`;
    return () => {
      el.style.translate = '';
    };
  });

  /** Card vừa chuyển bằng phím sang cột khác được dựng lại: trả focus về tay nắm của nó. */
  const refocus = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!refocus.current) return;
    board.current?.querySelector<HTMLElement>(`[data-card="${refocus.current}"] [data-handle]`)?.focus();
    refocus.current = null;
  });

  const cancel = () => {
    press.current = null;
    setDrag(null);
  };
  useEffect(() => {
    if (!drag) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && cancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drag]);

  const fullOf = (node: Computed) => (node.parentId ? (tree.byId[node.parentId]?.childIds ?? []) : tree.rootIds);
  const saveOrder = (node: Computed, next: readonly string[]) => {
    if (!sameList(next, fullOf(node))) reorder(next);
  };

  const changeTo = (node: Computed, status: Status) => {
    choose(node, status);
    // Mục cha còn chờ xác nhận thì chưa có gì để báo.
    if (node.childIds.length === 0) {
      floatMessage.show({ content: `Đã chuyển “${node.name}” sang ${STATUS_LABEL[status]}`, highlight: 'success', timeout: 5 });
    }
  };

  const columnAt = (x: number, y: number): Target | null => {
    for (const el of board.current?.querySelectorAll<HTMLElement>('[data-column]') ?? []) {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      if (x >= left && x < right && y >= top && y <= bottom) return el.dataset.column as Target;
    }
    return null;
  };

  const measure = (id: string, x: number, y: number): Omit<Drag, 'dx' | 'dy' | 'id'> => {
    const over = columnAt(x, y);
    if (!over || over === 'today') return { over, beforeId: null };
    const centers = inColumn(over)
      .filter((other) => other !== id)
      .flatMap((other) => {
        const rect = board.current?.querySelector(`[data-card="${other}"]`)?.getBoundingClientRect();
        return rect ? [{ id: other, y: rect.top + rect.height / 2 }] : [];
      });
    return { over, beforeId: dropSlot(centers, y) };
  };

  const dragProps = (node: Computed) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      // Cảm ứng để trình duyệt cuộn bình thường; nút trong card (trừ tay nắm) giữ việc của nó.
      // Người không đổi được gì vẫn kéo được vào cột Today.
      if (e.pointerType === 'touch' || e.button !== 0) return;
      if ((e.target as HTMLElement).closest('button:not([data-handle])')) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const { offsetLeft: left, offsetTop: top } = e.currentTarget;
      press.current = { id: node.id, x: e.clientX, y: e.clientY, left, top, moved: false };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const start = press.current;
      if (start?.id !== node.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!start.moved && Math.hypot(dx, dy) < DRAG_START) return;
      start.moved = true;
      setDrag({ id: node.id, dx, dy, ...measure(node.id, e.clientX, e.clientY) });
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const start = press.current;
      if (start?.id !== node.id) return;
      const { over, beforeId } = measure(node.id, e.clientX, e.clientY);
      cancel();
      if (!start.moved || !over) return;
      if (over === 'today') {
        if (!todayIds.includes(node.id)) void toggleToday(node.id, true);
      } else if (allowedFor(node).length === 0) return;
      else if (over === node.status) saveOrder(node, placeAmong(fullOf(node), inColumn(over), node.id, beforeId));
      else if (allowedFor(node).includes(over)) changeTo(node, over);
    },
    onPointerCancel: cancel,
  });

  const onKeyDown = (node: Computed) => (e: KeyboardEvent) => {
    const side = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!side && !step) return;
    e.preventDefault();
    refocus.current = node.id;
    if (step) {
      saveOrder(node, stepAmong(fullOf(node), inColumn(node.status), node.id, step));
      return;
    }
    const allowed = allowedFor(node);
    for (let i = COLUMNS.indexOf(node.status) + side; i >= 0 && i < COLUMNS.length; i += side) {
      if (allowed.includes(COLUMNS[i])) {
        changeTo(node, COLUMNS[i]);
        return;
      }
    }
  };

  const dragged = drag ? tree.byId[drag.id] : undefined;
  const isBlocked = (status: Status) =>
    !!dragged && dragged.status !== status && !allowedFor(dragged).includes(status);
  /** Cột không có card thu thành dải hẹp; card kéo tới, và thả được, thì mở ra. */
  const isShut = (status: Status) => inColumn(status).length === 0 && (drag?.over !== status || isBlocked(status));
  const boardWidth =
    COLUMNS.reduce((sum, status) => sum + (isShut(status) ? SHUT_WIDTH : OPEN_WIDTH), 0) + (COLUMNS.length - 1) * 12 + 24;

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 px-3 py-2">
        <div className="mr-auto flex min-w-0 flex-wrap items-center gap-x-3">
          <PathBar />
          {levels && (
            <p className="text-xs text-muted">
              {`Thẻ: cấp ${levels}`}
              {deeper && '. Chọn một mục ở cây bên trái để xem cấp dưới.'}
            </p>
          )}
        </div>
        <StatusLegend />
      </div>
      <div ref={board} className="flex min-h-0 flex-1 items-stretch overflow-auto border-t border-line">
        {childless ? (
          <div className="min-w-64 flex-1">
            <EmptyState title="Mục này không có cấp dưới" description="Chọn cấp trên ở cây bên trái để xem bảng Kanban." />
          </div>
        ) : (
          <FilterArea empty={empty}>
            <div className="flex min-h-full items-stretch gap-3 p-3" style={{ minWidth: boardWidth }}>
              {COLUMNS.map((status) => {
                const blocked = isBlocked(status);
                const shut = isShut(status);
                const target = !blocked && drag?.over === status && dragged?.status !== status;
                return (
                  <section
                    key={status}
                    data-column={status}
                    data-blocked={blocked || undefined}
                    aria-label={STATUS_LABEL[status]}
                    data-collapsed={shut || undefined}
                    className={`flex flex-col gap-2 rounded-lg border ${shut ? 'w-11 shrink-0 items-center py-2' : 'min-w-36 flex-1 p-2'} ${
                      target ? 'border-primary' : 'border-line'
                    } ${blocked ? 'opacity-40' : ''}`}
                  >
                    <h2 className={`flex items-center ${shut ? 'flex-col gap-2' : 'justify-between px-1'}`}>
                      <span className={shut ? '[writing-mode:vertical-rl]' : ''}>
                        <StatusPill status={status} />
                      </span>
                      <span className="text-xs text-secondary tabular-nums">{inColumn(status).length}</span>
                    </h2>
                    <ul className="flex flex-col gap-2">
                      {inColumn(status).map((id) => {
                        const node = tree.byId[id];
                        const movable = allowedFor(node).length > 0;
                        const tone = rowTone(node);
                        const moving = drag?.id === id;
                        const percent = progressPercent(node);
                        return (
                          <li
                            key={id}
                            data-card={id}
                            aria-current={id === itemId ? 'true' : undefined}
                            {...dragProps(node)}
                            style={moving ? { transform: `translate(${toCssPx(drag.dx)}px, ${toCssPx(drag.dy)}px) rotate(2deg)` } : undefined}
                            className={`flex flex-col gap-1.5 rounded-md border border-line bg-surface p-2 text-sm select-none ${
                              'pointer-fine:cursor-grab'
                            } ${moving ? 'relative z-20 cursor-grabbing! shadow-lg' : ''} ${tone.row} ${id === itemId ? 'border-primary bg-selected/25!' : ''}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <TypeBadge type={node.type} />
                              <span className="ml-auto">
                                <UrgentFlag node={node} />
                              </span>
                              {movable && (
                                <button
                                  type="button"
                                  data-handle
                                  aria-label={`Di chuyển ${node.name}`}
                                  className="inline-flex shrink-0 cursor-grab rounded text-muted focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:size-8 pointer-coarse:items-center pointer-coarse:justify-center"
                                  onKeyDown={onKeyDown(node)}
                                >
                                  <GripVertical className="size-4" aria-hidden />
                                </button>
                              )}
                            </div>
                            <button
                              type="button"
                              className={`cursor-pointer text-left font-medium wrap-break-word hover:underline ${tone.name}`}
                              onClick={() => openDetail(id)}
                            >
                              {node.name}
                            </button>
                            <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs text-secondary tabular-nums">
                              <span className="truncate">{node.assignee}</span>
                              {(node.start || node.end) && (
                                <span className="whitespace-nowrap">{`${formatShort(node.start)} – ${formatShort(node.end)}`}</span>
                              )}
                              {percent !== null && <span>{`${percent}%`}</span>}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          </FilterArea>
        )}
        <section
          data-column="today"
          aria-label="Hôm nay"
          className="right-0 z-10 flex md:sticky w-56 shrink-0 flex-col gap-2 border-l-2 border-line-strong bg-surface p-3"
        >
          <div className={`flex min-h-full flex-col gap-2 rounded-lg border bg-today p-2 ${drag?.over === 'today' ? 'border-primary' : 'border-line'}`}>
            <h2 className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                <Sun className="size-3.5" aria-hidden />
                Hôm nay
              </span>
              <span className="text-xs text-secondary tabular-nums">{marked.length}</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {marked.map((id) => {
                const node = allTree.byId[id];
                const tone = rowTone(node);
                return (
                  <li
                    key={id}
                    data-today-card={id}
                    aria-current={id === itemId ? 'true' : undefined}
                    className={`flex flex-col gap-1 rounded-md border border-line bg-surface p-2 text-sm ${tone.row} ${
                      isClosed(node.status) ? 'opacity-60' : ''
                    } ${id === itemId ? 'border-primary bg-selected/25!' : ''}`}
                  >
                    <div className="flex items-center gap-1">
                      <TypeBadge type={node.type} />
                      <StatusIcon status={node.status} />
                      <span className="ml-auto">
                        <RemoveToday id={id} name={node.name} />
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`cursor-pointer text-left font-medium wrap-break-word hover:underline ${tone.name}`}
                      onClick={() => openDetail(id)}
                    >
                      {node.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </div>
      {dialog}
    </div>
  );
}
