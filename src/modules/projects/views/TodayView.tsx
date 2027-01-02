import { Fragment, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { addDays, formatShort, todayIso } from '../../../shared/lib/dates';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ChevronRight, ListTree } from '../../../shared/ui/icons';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { CheckInCell } from '../components/CheckInCell';
import { CheckInHistory } from '../components/CheckInHistory';
import { rowTone, StatusPill, TypeBadge, UrgentFlag } from '../components/common';
import { DaysLeft } from '../components/DaysLeft';
import { ReorderHandle, type ReorderDragProps } from '../components/ReorderHandle';
import { StatusField } from '../components/StatusField';
import { RemoveToday, TodayChip } from '../components/TodayButton';
import { DUE_RULES, openLeaves, WARN_DAYS, type DueContext } from '../domain/dueRules';
import { dropSlot, placeAmong, sameList, stepAmong } from '../domain/order';
import { todayOrder, urgentOrder } from '../domain/today';
import { pathTo, type Tree } from '../domain/tree';
import { isClosed, type Computed } from '../domain/types';
import { useProjectRoute } from '../routing';
import { useCheckInRows } from '../store/useCheckInRows';
import { useCheckins } from '../store/checkins';
import { useData } from '../store/data';
import { useHolidayDates } from '../store/holidays';
import { useRightsOf } from '../store/rights';
import { useToday } from '../store/today';
import { useProjectsUi } from '../store/ui';
import { useCheckinToday } from '../store/useCheckinToday';
import type { TodayTab } from '../url';
import { useShowInList } from './useShowInList';

const rowSelector = (id: string) => `tr[data-item="${id}"]`;

const FILTERS: { tab?: TodayTab; label: string; table: string }[] = [
  { label: 'Của tôi', table: 'Việc hôm nay' },
  { tab: 'overdue', label: 'Quá hạn', table: 'Việc quá hạn' },
  { tab: 'due', label: 'Đến hạn hôm nay', table: 'Việc đến hạn hôm nay' },
  { tab: 'hold', label: 'Hold', table: 'Việc Hold' },
  { tab: 'stale', label: 'Lâu chưa check-in', table: 'Việc lâu chưa check-in' },
  { tab: 'urgent', label: 'Gấp', table: 'Việc Gấp' },
];

/** Điện thoại: mỗi dòng xếp thành khối, tên chiếm cả hàng. */
const CELL = 'px-1.5 py-1 align-middle max-sm:block';

/**
 * Bảng việc theo bộ lọc: Của tôi (việc đã đánh dấu Hôm nay, theo thứ tự ưu tiên riêng), các dấu hiệu theo hạn và
 * check-in (cùng quy tắc với Báo cáo), và Gấp. Không phụ thuộc node đang chọn hay vùng khóa.
 */
export function TodayView({ tree }: { tree: Tree }) {
  const ids = useToday((s) => s.ids);
  const reorder = useToday((s) => s.reorder);
  const items = useData((s) => s.items);
  const { openDetail, itemId, tab, setTab } = useProjectRoute();
  const filter = FILTERS.find((entry) => entry.tab === tab) ?? FILTERS[0];
  const mine = !filter.tab;

  const today = todayIso();
  const checkins = useCheckInRows(addDays(today, 1 - WARN_DAYS), addDays(today, 1));
  // Số lần của hôm nay đổi ngay khi check-in, nên việc vừa check-in rời danh sách mà không phải đọc lại.
  const counts = useCheckins((s) => s.counts);
  const rightsOf = useRightsOf();
  const lists = useMemo(() => {
    const context: DueContext = {
      today,
      checkedIds: new Set([...checkins.rows.map((row) => row.itemId), ...Object.keys(counts)]),
      canCheckIn: (id) => rightsOf(id).edit,
    };
    const leaves = openLeaves(tree, null);
    const by = (rule: keyof typeof DUE_RULES) => leaves.filter((row) => DUE_RULES[rule](row.node, context)).map((row) => row.node.id);
    return {
      mine: todayOrder(ids, tree.byId),
      overdue: by('overdue'),
      due: by('today'),
      hold: by('hold'),
      stale: by('stale'),
      urgent: urgentOrder(Object.values(tree.byId)),
    };
  }, [tree, ids, today, checkins.rows, counts, rightsOf]);
  const shown = lists.mine;
  const listed = lists[filter.tab ?? 'mine'];
  /** Chưa đọc được check-in thì chưa biết số việc lâu chưa check-in. */
  const unknown = checkins.state === 'loading' ? '…' : checkins.state === 'error' ? '?' : null;

  useCheckinToday();
  const holidays = useHolidayDates();
  const showInList = useShowInList();
  /** Mục đang xem lịch sử check-in. */
  const [historyFor, setHistoryFor] = useState<string | null>(null);
  const historyNode = historyFor ? tree.byId[historyFor] : undefined;
  // Sang xem mục khác thì đóng lịch sử, để nó không che khung chi tiết đã đổi nội dung.
  useEffect(() => setHistoryFor(null), [itemId]);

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
          const rect = document.querySelector(rowSelector(other))?.getBoundingClientRect();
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

  const expanded = useProjectsUi((s) => s.expanded);
  const setExpanded = useProjectsUi((s) => s.setExpanded);
  const isOpen = (id: string) => expanded[`today:${id}`] === true;
  const toggle = (id: string) => setExpanded({ [`today:${id}`]: !isOpen(id) });

  /** Cấp dưới đang mở của một mục, theo thứ tự hiển thị. */
  const below = (node: Computed, depth: number): { node: Computed; depth: number }[] =>
    isOpen(node.id)
      ? node.childIds.flatMap((id) => [{ node: tree.byId[id], depth }, ...below(tree.byId[id], depth + 1)])
      : [];

  const row = (node: Computed, depth: number, edge: 'top' | 'bottom' | null) => {
    const top = depth === 0;
    const tone = rowTone(node);
    const closed = isClosed(node.status);
    const hasChildren = node.childIds.length > 0;
    const path = top
      ? pathTo(items, node.id)
          .slice(0, -1)
          .map((p) => p.name)
          .join(' / ')
      : '';
    return (
      <tr
        {...(top ? { 'data-item': node.id } : { 'data-sub': node.id })}
        aria-current={node.id === itemId ? 'true' : undefined}
        // Bấm chỗ trống để mở, đóng cấp dưới; bàn phím dùng nút mũi tên.
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (!hasChildren || !e.currentTarget.contains(target)) return;
          if (!target.closest('button, select, input, a, label, fieldset')) toggle(node.id);
        }}
        className={`group border-b border-line hover:bg-hover max-sm:flex max-sm:flex-wrap max-sm:items-center ${tone.row} ${hasChildren ? 'cursor-pointer' : ''} ${top && drag?.id === node.id ? 'opacity-50' : ''} ${node.id === itemId ? '[&>td]:bg-selected/25! [&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-primary)]' : ''} ${edge === 'top' ? '[&>td]:shadow-[inset_0_2px_0_0_var(--color-primary)]' : ''} ${edge === 'bottom' ? '[&>td]:shadow-[inset_0_-2px_0_0_var(--color-primary)]' : ''}`}
      >
        <td className={`${CELL} max-sm:basis-full`}>
          <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: depth * 20 }}>
            <span className="flex w-5 shrink-0 justify-center pointer-coarse:w-8">
              {top && mine && groupOf(node.id).length > 1 && (
                <ReorderHandle
                  label={`Đổi thứ tự ${node.name}`}
                  onMove={(delta) => move(node.id, delta)}
                  dragProps={dragProps(node.id)}
                  className="pointer-coarse:inline-flex! pointer-coarse:size-8"
                />
              )}
            </span>
            {hasChildren ? (
              <button
                type="button"
                aria-label="Cấp dưới"
                aria-expanded={isOpen(node.id)}
                className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-ink/8"
                onClick={() => toggle(node.id)}
              >
                <ChevronRight className={`size-4 transition-transform ${isOpen(node.id) ? 'rotate-90' : ''}`} />
              </button>
            ) : (
              <span aria-hidden className="size-6 shrink-0" />
            )}
            <span className="hidden shrink-0 @min-[800px]:inline-flex">
              <TypeBadge type={node.type} />
            </span>
            <div className={`min-w-0 flex-1 ${closed ? 'opacity-60' : ''}`}>
              <div className="flex min-w-0 items-center gap-1">
                <button
                  type="button"
                  className={`line-clamp-2 min-w-0 cursor-pointer text-left break-words hover:underline ${top ? 'font-medium' : ''} ${tone.name}`}
                  title={node.name}
                  onClick={() => openDetail(node.id)}
                >
                  {node.name}
                </button>
                {top && (
                  <Tooltip content="Xem trong Danh sách">
                    <Button
                      variant="icon"
                      size="sm"
                      className="size-6!"
                      aria-label={`Xem trong Danh sách: ${node.name}`}
                      onClick={() => showInList(node.id)}
                    >
                      <ListTree className="size-4" aria-hidden />
                    </Button>
                  </Tooltip>
                )}
                <UrgentFlag node={node} compact={!top} />
              </div>
              {path && <p className="truncate text-xs text-secondary">{path}</p>}
            </div>
          </div>
        </td>
        <td className={`${CELL} text-center text-[11px]`}>
          {top ? (
            <fieldset disabled={!rightsOf(node.id).edit} className="contents">
              <StatusField node={node} compact />
            </fieldset>
          ) : (
            <StatusPill status={node.status} />
          )}
        </td>
        <td data-start className={`${CELL} text-center text-xs text-secondary tabular-nums sm:@max-[719px]:hidden`}>
          {formatShort(node.start)}
        </td>
        <td data-end className={`${CELL} text-center text-xs text-secondary tabular-nums`}>
          {formatShort(node.end)}
        </td>
        <td data-left className={`${CELL} text-center text-xs text-secondary tabular-nums`}>
          <DaysLeft end={node.end} today={today} holidays={holidays} closed={closed} />
        </td>
        <td className={`${CELL} text-center`}>
          <CheckInCell node={node} onHistory={setHistoryFor} alwaysShown />
        </td>
        <td className={`${CELL} text-center`}>
          {top && (mine ? <RemoveToday id={node.id} name={node.name} /> : <TodayChip id={node.id} name={node.name} />)}
        </td>
      </tr>
    );
  };

  const table = () => (
    <table aria-label={filter.table} className="w-full border-collapse text-sm max-sm:block sm:table-fixed">
      <thead className="sticky top-0 z-10 bg-bar text-[11px] text-muted max-sm:hidden">
        <tr className="text-center whitespace-nowrap uppercase [&>th]:px-1.5 [&>th]:py-2 [&>th]:font-medium">
          <th>Công việc</th>
          <th className="w-28">Trạng thái</th>
          <th className="w-16 sm:@max-[719px]:hidden">Bắt đầu</th>
          <th className="w-16">Kết thúc</th>
          <th className="w-28">Còn lại</th>
          <th className="w-16">Check-in</th>
          <th className="w-16">Hôm nay</th>
        </tr>
      </thead>
      <tbody className="max-sm:block">
        {listed.map((id) => {
          const node = tree.byId[id];
          const rows = [{ node, depth: 0 }, ...below(node, 1)];
          const edge = mine ? dropEdge(id) : null;
          return (
            <Fragment key={id}>
              {rows.map((entry, index) => (
                // Vạch thả ở trên dòng của mục, hoặc dưới dòng cuối của cả nhánh.
                <Fragment key={entry.node.id}>
                  {row(
                    entry.node,
                    entry.depth,
                    (edge === 'top' && index === 0) || (edge === 'bottom' && index === rows.length - 1) ? edge : null,
                  )}
                </Fragment>
              ))}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );

  const content = (): ReactNode => {
    if (filter.tab === 'stale' && checkins.state === 'loading') return <EmptyState tone="loading" title="Đang tải…" />;
    if (filter.tab === 'stale' && checkins.state === 'error') {
      return (
        <EmptyState
          tone="error"
          title="Chưa tải được check-in"
          description="Các bộ lọc khác vẫn xem được."
          action={<Button onClick={checkins.reload}>Thử lại</Button>}
        />
      );
    }
    if (listed.length > 0) return table();
    if (filter.tab === 'urgent') {
      return <EmptyState title="Không có việc Gấp" description="Bật cờ Gấp ở Chi tiết một mục thì mục đó hiện ở đây." />;
    }
    if (mine) {
      return (
        <EmptyState
          title="Chưa có việc nào cho hôm nay"
          description="Mở Chi tiết một mục rồi bấm nút Hôm nay, hoặc kéo card vào cột Hôm nay ở Kanban."
        />
      );
    }
    return <EmptyState title="Không có việc nào ở mục này" />;
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div role="group" aria-label="Bộ lọc" className="ui-view-toolbar flex shrink-0 flex-wrap items-center gap-1 px-3 py-2">
        {FILTERS.map((entry) => {
          const count = lists[entry.tab ?? 'mine'].length;
          const value = entry.tab === 'stale' && unknown ? unknown : count;
          return (
            <ToolbarButton
              key={entry.label}
              aria-pressed={entry === filter}
              count={value}
              alert={entry.tab === 'overdue' && count > 0}
              onClick={() => entry !== filter && setTab(entry.tab)}
            >
              {entry.label}
            </ToolbarButton>
          );
        })}
      </div>
      <div className="@container min-h-0 flex-1 overflow-auto border-t border-line bg-surface">{content()}</div>
      {historyNode && <CheckInHistory key={historyNode.id} node={historyNode} onClose={() => setHistoryFor(null)} />}
    </div>
  );
}
