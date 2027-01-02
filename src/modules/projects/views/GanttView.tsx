import { toCssPx } from '../../../shared/lib/display';
import { Flame, SquareDashed } from '../../../shared/ui/icons';
import { treeGuides } from '../../../shared/lib/treeGuides';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ResizeHandle } from '../../../shared/ui/ResizeHandle';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { ToolbarTrack } from '../../../shared/ui/ToolbarTrack';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { branchRange } from '../domain/outline';
import { useProjectsUi } from '../store/ui';
import { AddButton } from '../components/AddButton';
import { useRightsOf } from '../store/rights';
import { ReorderHandle } from '../components/ReorderHandle';
import { rowTone, StatusIcon, StatusLegend, statusSummary } from '../components/common';
import { FilterArea } from '../components/FilterArea';
import { addDays, dayCount, diffDays, duration, formatDate, formatShort, todayIso, weekday } from '../../../shared/lib/dates';
import { buildTree, progressPercent, setRange, shiftSubtree, timeSpan, type Dates } from '../domain/tree';
import type { Computed, Items } from '../domain/types';
import { useData } from '../store/data';
import { useLock } from '../store/useLock';
import { lockTree } from '../domain/lock';
import { useElementWidth } from '../../../shared/lib/elementWidth';
import { useProjectRoute } from '../routing';
import { markClass } from './appearance';
import { NAME_DEFAULT, NAME_MAX, NAME_MIN, NAME_STEP, useGanttNameWidth, fitNameWidth } from './ganttWidth';
import { ExportButton } from '../components/ExportButton';
import { DependencyButton } from '../components/DependencyButton';
import { TreeRow } from '../components/TreeRow';
import { rowNumbers } from '../domain/outline';
import { OpenToButtons } from './OpenToButtons';
import { useOutline } from './useOutline';
import { REORDER_AREA, REORDER_ROW, useReorder } from './useReorder';

const ZOOM = { day: 34, week: 14, month: 5 } as const;
type Zoom = keyof typeof ZOOM;
const ZOOM_LABEL: Record<Zoom, string> = { day: 'Ngày', week: 'Tuần', month: 'Tháng' };
const ROW_H = 36;

/** `badge`: kéo huy hiệu của mục mới có một ngày. */
type DragMode = 'move' | 'start' | 'end' | 'badge';
interface Drag {
  id: string;
  mode: DragMode;
  originX: number;
  days: number;
}

/** Kết quả của một thao tác kéo: dời cả nhánh, hoặc đổi một đầu (mục cha thì co giãn cấp dưới). */
function applyDrag(items: Items, drag: Drag): Items {
  if (drag.mode === 'move') return shiftSubtree(items, drag.id, drag.days);
  // Ngày của mục cha được tính từ cấp con, không lấy giá trị đang lưu.
  const node = buildTree(items).byId[drag.id];
  if (drag.mode === 'badge') {
    // Mục cha chỉ dời; mục lá kéo về phía còn thiếu thì tạo ngày đó, kéo phía kia thì dời ngày đang có.
    if (node.childIds.length) return shiftSubtree(items, drag.id, drag.days);
    const dates = badgeDates(node, drag.days);
    return setRange(items, drag.id, dates.start, dates.end);
  }
  // Thanh chỉ có khi đủ hai ngày.
  const start = node.start!;
  const end = node.end!;
  if (drag.mode === 'start') {
    const next = addDays(start, drag.days);
    return setRange(items, drag.id, next > end ? end : next, end);
  }
  const next = addDays(end, drag.days);
  return setRange(items, drag.id, start, next < start ? start : next);
}

/** Ngày của mục lá sau khi kéo huy hiệu đi `days` ngày. */
function badgeDates({ start, end }: Dates, days: number): Dates {
  if (end) return days < 0 ? { start: addDays(end, days), end } : { end: addDays(end, days) };
  return days > 0 ? { start, end: addDays(start!, days) } : { start: addDays(start!, days) };
}

export function GanttView() {
  const items = useData((s) => s.items);
  const shift = useData((s) => s.shift);
  const setDates = useData((s) => s.setDates);
  const { openDetail, scopeId, itemId } = useProjectRoute();
  const [zoom, setZoom] = useState<Zoom>('week');
  const [drag, setDrag] = useState<Drag | null>(null);
  const dayW = ZOOM[zoom];
  // Độ rộng cố định, không đổi theo node đang chọn.
  const nameWidth = useGanttNameWidth((s) => s.width);
  const setNameWidth = useGanttNameWidth((s) => s.setWidth);

  const lockId = useLock();
  const committed = useMemo(() => lockTree(buildTree(items), lockId), [items, lockId]);
  // Trong lúc kéo, xem trước kết quả để các cấp trên cập nhật ngay.
  const tree = useMemo(
    // Kéo huy hiệu thì không dựng lại cây: huy hiệu đang giữ con trỏ phải còn nguyên tại chỗ.
    () => (drag && drag.mode !== 'badge' ? lockTree(buildTree(applyDrag(items, drag)), lockId) : committed),
    [items, drag, committed, lockId],
  );
  const { roots, rows, toggle, openTo, levels, openLevel, empty, filtering } = useOutline('gantt', tree, 'task');
  const reorder = useReorder(tree, rows);
  const rights = useRightsOf();

  // Khung thời gian tính từ dữ liệu đã lưu nên đứng yên khi đang kéo.
  const range = useMemo(() => {
    const today = todayIso();
    // Gồm cả mục Cancelled: ngày của cha không còn bao chúng.
    const span = timeSpan(committed, roots);
    const first = span && span.first < today ? span.first : today;
    const last = span && span.last > today ? span.last : today;
    // Bắt đầu từ thứ Hai, chừa lề hai bên để còn chỗ kéo.
    const padded = addDays(first, -14);
    const start = addDays(padded, -((weekday(padded) + 6) % 7));
    return { start, days: diffDays(start, last) + 45 };
  }, [committed, roots]);

  const days = useMemo(() => Array.from({ length: range.days }, (_, i) => addDays(range.start, i)), [range]);
  const months = useMemo(() => {
    const result: { key: string; from: number; length: number }[] = [];
    days.forEach((d, i) => {
      const key = d.slice(0, 7);
      const last = result[result.length - 1];
      if (last?.key === key) last.length++;
      else result.push({ key, from: i, length: 1 });
    });
    return result;
  }, [days]);

  const width = range.days * dayW;
  const todayX = diffDays(range.start, todayIso()) * dayW;
  const scrollRef = useRef<HTMLDivElement>(null);
  // Khung chi tiết ghim làm vùng hẹp lại: cột Tên không được chiếm quá nửa, để còn thấy trục thời gian.
  const area = useElementWidth(scrollRef);
  const shownName = area ? Math.max(NAME_MIN, Math.min(nameWidth, Math.floor(area / 2))) : nameWidth;
  // Nhánh đang khoanh, nhớ theo phạm vi như Danh sách.
  const focusKey = `gantt:${scopeId ?? ''}`;
  const focusId = useProjectsUi((s) => s.focus[focusKey] ?? null);
  const setFocus = useProjectsUi((s) => s.setFocus);
  const setFocusId = (id: string | null) => setFocus(focusKey, id);
  const guides = treeGuides(rows.map((r) => r.depth));
  const group = branchRange(
    rows.map(({ node, depth, expandable }) => ({ id: node.id, depth, expandable })),
    focusId,
  );
  const scrollToToday = () => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ left: Math.max(0, todayX - el.clientWidth / 3), behavior: 'smooth' });
  };

  // Lần đầu: cuộn tới đầu dữ liệu. Đổi zoom: giữ mốc thời gian đang xem.
  const previousDayW = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || previousDayW.current === dayW) return;
    if (previousDayW.current === null) {
      const first = timeSpan(committed, roots)?.first ?? todayIso();
      el.scrollLeft = Math.max(0, (diffDays(range.start, first) - 3) * dayW);
    } else {
      el.scrollLeft = (el.scrollLeft / previousDayW.current) * dayW;
    }
    previousDayW.current = dayW;
  }, [dayW, roots, committed, range]);

  useEffect(() => {
    if (!drag) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrag(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drag]);

  /** Bấm vào dòng của mục chưa có ngày: đặt ngày kết thúc tại chỗ bấm. Chỉ bằng chuột, như kéo thanh. */
  const createEnd = (id: string, e: ReactMouseEvent<HTMLElement>) => {
    if ((e.nativeEvent as globalThis.PointerEvent).pointerType === 'touch') return;
    const day = Math.floor(toCssPx(e.clientX - e.currentTarget.getBoundingClientRect().left) / dayW);
    setDates(id, undefined, addDays(range.start, day));
  };

  const dragProps = (node: Computed, mode: DragMode) => {
    const active = drag?.id === node.id && drag.mode === mode;
    return {
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        // Trên cảm ứng để trình duyệt cuộn bình thường; chạm vào thanh sẽ mở chi tiết.
        if (e.pointerType === 'touch' || e.button !== 0 || !rights(node.id).edit) return;
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({ id: node.id, mode, originX: e.clientX, days: 0 });
      },
      onPointerMove: (e: ReactPointerEvent) => {
        if (!active) return;
        e.stopPropagation();
        const moved = Math.round(toCssPx(e.clientX - drag.originX) / dayW);
        if (moved !== drag.days) setDrag({ ...drag, days: moved });
      },
      onPointerUp: (e: ReactPointerEvent) => {
        if (!active) return;
        e.stopPropagation();
        setDrag(null);
        const days = Math.round(toCssPx(e.clientX - drag.originX) / dayW);
        if (days === 0) {
          if (Math.abs(e.clientX - drag.originX) < 4) openDetail(node.id);
        } else if (mode === 'move') {
          shift(node.id, days);
        } else {
          const result = buildTree(applyDrag(items, { ...drag, days })).byId[node.id];
          setDates(node.id, result.start, result.end);
        }
      },
      onPointerCancel: () => setDrag(null),
    };
  };

  /** Thanh và huy hiệu hành xử như nút: Enter mở ngay; Space không cuộn trang khi nhấn, mở khi nhả. */
  const openKeys = (id: string) => ({
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      if (e.key === 'Enter') openDetail(id);
      else if (e.key === ' ') e.preventDefault();
    },
    onKeyUp: (e: { key: string }) => {
      if (e.key === ' ') openDetail(id);
    },
  });

  // Dưới `md` cột Tên theo bề rộng khung (160px ở điện thoại, tới 288px khi phóng to) để tên không còn vài chữ.
  const nameColumn =
    'sticky left-0 z-20 w-(--name-narrow) shrink-0 border-r border-line bg-surface md:w-(--name-w)';

  return (
    <div className="flex h-full flex-col">
      <div className="ui-view-toolbar flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <ToolbarTrack label="Mức zoom">
              {(Object.keys(ZOOM) as Zoom[]).map((z) => (
                <ToolbarButton key={z} aria-pressed={zoom === z} onClick={() => setZoom(z)}>
                  {ZOOM_LABEL[z]}
                </ToolbarButton>
              ))}
            </ToolbarTrack>
            <ToolbarButton onClick={scrollToToday}>Hôm nay</ToolbarButton>
          </div>
          <OpenToButtons
            levels={levels}
            active={openLevel}
            onPick={(level) => {
              setFocusId(null);
              openTo(level);
            }}
          />
          <ExportButton
            name="gantt"
            gantt
            rows={() => {
              const numbers = rowNumbers(rows.map((r) => r.node));
              return rows.map(({ node, depth }) => ({ node, depth, no: numbers[node.id] ?? '' }));
            }}
          />
          <DependencyButton />
        </div>
        <StatusLegend />
      </div>

      <FilterArea empty={empty} className="flex flex-col">
        {/* Mép kéo nằm ngoài vùng cuộn nên đứng yên khi cuộn ngang. */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <ResizeHandle
            label="Độ rộng cột tên"
            value={shownName}
            min={NAME_MIN}
            max={NAME_MAX}
            step={NAME_STEP}
            resetValue={NAME_DEFAULT}
            onChange={setNameWidth}
            // Bấm đúp: đặt vừa nội dung đang hiện một lần, rồi giữ nguyên.
            onReset={() => scrollRef.current && setNameWidth(fitNameWidth(scrollRef.current))}
            className="absolute inset-y-0 z-30 hidden md:block"
            style={{ left: shownName - 4 }}
          />
          <div
            ref={scrollRef}
            {...{ [REORDER_AREA]: '' }}
            className="min-h-0 flex-1 overflow-auto border-t border-line bg-surface select-none"
          >
            <div className="w-max" style={{ '--name-w': `${shownName}px`, '--name-narrow': 'clamp(10rem, 45vw, 18rem)' } as CSSProperties}>
              {/* Tiêu đề thời gian */}
              <div className="sticky top-0 z-30 flex border-b border-line bg-surface">
                <div className={`${nameColumn} flex items-end px-3 pb-1 text-xs font-medium text-muted`}>Tên</div>
                <div className="relative h-12" style={{ width }}>
                  {months.map((m) => (
                    <div
                      key={m.key}
                      className="absolute top-0 h-6 overflow-clip border-l border-line text-xs leading-6 font-semibold whitespace-nowrap"
                      style={{ left: m.from * dayW, width: m.length * dayW }}
                    >
                      {/* Nhãn tháng bám theo mép trái khi cuộn ngang. */}
                      <span className="sticky left-(--name-narrow) inline-block px-1.5 md:left-(--name-w)">
                        Tháng {Number(m.key.slice(5))}/{m.key.slice(0, 4)}
                      </span>
                    </div>
                  ))}
                  {days.map((d, i) => {
                    if (zoom === 'month' || (zoom === 'week' && weekday(d) !== 1)) return null;
                    return (
                      <div
                        key={d}
                        className="absolute top-6 h-6 overflow-hidden border-l border-line text-center text-[11px] leading-6 text-muted"
                        style={{ left: i * dayW, width: dayW * (zoom === 'week' ? 7 : 1) }}
                      >
                        {zoom === 'week' ? formatShort(d) : Number(d.slice(8))}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="relative">
                {/* Nền: cuối tuần, đường chia tuần, vạch hôm nay */}
                <div className="pointer-events-none absolute inset-y-0 left-(--name-narrow) md:left-(--name-w)" style={{ width }}>
                  {days.map((d, i) => {
                    const day = weekday(d);
                    return (
                      <div key={d}>
                        {zoom !== 'month' && (day === 0 || day === 6) && (
                          <div
                            className="absolute inset-y-0 bg-hover/70"
                            style={{ left: i * dayW, width: dayW }}
                          />
                        )}
                        {(day === 1 || zoom === 'day') && (
                          <div className="absolute inset-y-0 w-px bg-line" style={{ left: i * dayW }} />
                        )}
                      </div>
                    );
                  })}
                  <div className="absolute inset-y-0 w-0.5 bg-red-500" style={{ left: todayX + dayW / 2 }} />
                </div>

                {/* Mũi tên dependency: trên thanh, dưới cột Tên; không nhận chuột. */}
                <svg
                  aria-hidden
                  className="pointer-events-none absolute top-0 left-(--name-narrow) z-10 text-secondary md:left-(--name-w)"
                  width={width}
                  height={rows.length * ROW_H}
                >
                  {rows.map(({ node }, index) => {
                    const from = rows.findIndex((row) => row.node.id === node.predecessorId);
                    const before = rows[from]?.node;
                    const drawn = (at: number) => !group || (at >= group.from && at <= group.to);
                    if (!before?.end || !node.start || !drawn(from) || !drawn(index)) return null;
                    const x1 = (diffDays(range.start, before.end) + 1) * dayW;
                    const x2 = diffDays(range.start, node.start) * dayW;
                    const y1 = from * ROW_H + ROW_H / 2;
                    const y2 = index * ROW_H + ROW_H / 2;
                    // Đi ra khỏi thanh trước, luồn giữa hai dòng rồi vào đầu thanh sau.
                    const between = y1 + (y2 > y1 ? ROW_H / 2 : -ROW_H / 2);
                    return (
                      <g key={node.id} data-link={`${before.id}>${node.id}`} stroke="currentColor" strokeWidth="1.5">
                        <path fill="none" d={`M ${x1} ${y1} h 5 V ${between} H ${x2 - 8} V ${y2} h 4`} />
                        <path fill="currentColor" d={`M ${x2} ${y2} l -5 -4 v 8 z`} />
                      </g>
                    );
                  })}
                </svg>

                {rows.map(({ node, open, expandable, context }, index) => {
                  const isParent = node.childIds.length > 0;
                  const x = (date: string) => diffDays(range.start, date) * dayW;
                  const dated = !!node.start && !!node.end;
                  /** Ngày duy nhất đang có; `undefined` khi đủ hai ngày hoặc không ngày nào. */
                  const single = dated ? undefined : (node.start ?? node.end);
                  const creatable = !node.start && !node.end && !isParent && rights(node.id).edit;
                  const left = dated ? x(node.start!) : 0;
                  const barWidth = dated ? duration(node.start!, node.end!) * dayW : 0;
                  const percent = progressPercent(node);
                  const dragging = drag?.id === node.id;
                  const done = percent === null ? '' : `, ${percent}% hoàn thành`;
                  const dropEdge = reorder.dropLine?.index === index ? reorder.dropLine.edge : null;
                  const draggedRows = reorder.draggedRows;
                  const beingMoved = !!draggedRows && index >= draggedRows.from && index <= draggedRows.to;
                  // Đang khoanh nhánh thì chỉ nhóm của nó vẽ thanh, có khung bao.
                  const inGroup = !!group && index >= group.from && index <= group.to;
                  const detailed = !group || inGroup;
                  const framed = !!group && node.id === focusId;
                  const frame = inGroup
                    ? [index === group.from && 'border-t border-t-primary', index === group.to && 'border-b border-b-primary']
                        .filter(Boolean)
                        .join(' ')
                    : '';
                  return (
                    <div
                      key={node.id}
                      // Bấm ngoài khung thì bỏ khung; thao tác của cú bấm vẫn chạy sau đó.
                      onClickCapture={() => {
                        if (group && !inGroup) setFocusId(null);
                      }}
                      {...{ [REORDER_ROW]: node.id }}
                      data-drop={dropEdge ?? undefined}
                      aria-current={node.id === itemId ? 'true' : undefined}
                      className={`relative flex border-b border-line ${beingMoved ? 'opacity-50' : ''}`}
                      style={{ height: ROW_H }}
                    >
                      {dropEdge && (
                        <div
                          aria-hidden
                          data-drop-line={dropEdge}
                          className={`pointer-events-none absolute inset-x-0 z-40 h-0.5 bg-primary ${dropEdge === 'top' ? 'top-0' : 'bottom-0'}`}
                        />
                      )}
                      {/* Bấm chỗ trống để mở, đóng nhánh. */}
                      <div
                        data-name-cell={node.id}
                        className={`group ${nameColumn} relative flex items-center gap-1 pr-2 ${expandable ? 'cursor-pointer' : ''} ${frame} ${inGroup ? 'border-l border-l-primary' : ''} ${node.id === itemId ? 'bg-selected/25! shadow-[inset_3px_0_0_0_var(--color-primary)]' : ''}`}
                        style={{ paddingLeft: 18 }}
                        onClick={(e) => {
                          if (expandable && !(e.target as HTMLElement).closest('button')) toggle(node);
                        }}
                      >
                        {reorder.canMove(node.id) && (
                          <ReorderHandle
                            label={`Đổi thứ tự ${node.name}`}
                            onMove={(delta) => reorder.move(node.id, delta)}
                            dragProps={reorder.dragProps(node.id)}
                            className="absolute top-1/2 left-0.5 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                          />
                        )}
                        {expandable ? (
                          <Tooltip content="Khoanh nhánh">
                            <button
                              type="button"
                              aria-label="Khoanh nhánh"
                              aria-pressed={framed}
                              className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-hover ${framed ? 'bg-selected text-selected-ink' : 'text-muted'}`}
                              onClick={() => setFocusId(framed ? null : node.id)}
                            >
                              <SquareDashed className="size-4" aria-hidden />
                            </button>
                          </Tooltip>
                        ) : (
                          // Giữ chỗ để tên các dòng thẳng cột.
                          <span aria-hidden className="size-6 shrink-0" />
                        )}
                        {/* Sau cột khoanh: 18px lề, 24px nút, 4px khoảng cách. */}
                        <TreeRow
                          node={node}
                          guide={guides[index]}
                          open={expandable ? open : undefined}
                          onToggle={() => toggle(node)}
                          offset={46}
                          nameClass={`${isParent ? 'font-medium' : ''} ${context ? 'text-muted' : rowTone(node, filtering).name}`}
                          onPick={() => openDetail(node.id)}
                          revealOnFocus
                        />
                        <AddButton node={node} className="ml-auto" />
                      </div>
                      <div
                        className={`relative ${creatable ? 'cursor-copy' : ''} ${frame} ${inGroup ? 'border-r border-r-primary' : ''}`}
                        style={{ width }}
                        {...(creatable && {
                          'data-track': node.id,
                          title: 'Bấm để đặt ngày kết thúc',
                          onClick: (e: ReactMouseEvent<HTMLElement>) => createEnd(node.id, e),
                        })}
                      >
                        {detailed && single && (
                          <Tooltip content={`${node.name}\n${node.start ? 'Bắt đầu' : 'Kết thúc'} ${formatDate(single)}`} disabled={dragging}>
                            <div
                              data-badge={node.id}
                              role="button"
                              tabIndex={0}
                              aria-label={`${node.name}: ${node.start ? 'bắt đầu' : 'kết thúc'} ${formatDate(single)}, chưa có ngày ${node.start ? 'kết thúc' : 'bắt đầu'}, ${statusSummary(node)}${done}`}
                              className={`${markClass(node, filtering)} ${context ? 'mark-context' : ''} absolute top-2 z-10 grid size-5 place-items-center rounded-full border border-(--st-border) bg-(--st-bg) text-(--st-text) ${rights(node.id).edit ? 'cursor-ew-resize' : 'cursor-pointer'}`}
                              style={{ left: x(single) + dayW / 2 - 10 }}
                              {...openKeys(node.id)}
                              onClick={(e) => {
                                const touch = (e.nativeEvent as globalThis.PointerEvent).pointerType === 'touch';
                                if (touch || !rights(node.id).edit) openDetail(node.id);
                              }}
                              {...dragProps(node, 'badge')}
                            >
                              <StatusIcon status={node.status} decorative />
                            </div>
                          </Tooltip>
                        )}
                        {single && dragging && drag.days !== 0 && (() => {
                          const next = isParent
                            ? { start: node.start && addDays(node.start, drag.days), end: node.end && addDays(node.end, drag.days) }
                            : badgeDates(node, drag.days);
                          const first = (next.start ?? next.end)!;
                          const last = (next.end ?? next.start)!;
                          return (
                            <div
                              data-preview
                              aria-hidden
                              className="pointer-events-none absolute top-1.5 h-6 rounded-md border-2 border-dashed border-primary"
                              style={{ left: x(first), width: duration(first, last) * dayW }}
                            >
                              <span className="absolute top-1/2 left-full ml-1.5 -translate-y-1/2 rounded bg-ink px-1.5 py-0.5 text-[11px] whitespace-nowrap text-surface">
                                {formatShort(next.start)} – {formatShort(next.end)}
                              </span>
                            </div>
                          );
                        })()}
                        {detailed && dated && (
                        <Tooltip content={`${node.name}\n${formatDate(node.start)} – ${formatDate(node.end)} (${dayCount(node.start, node.end)} ngày)${done}`} disabled={dragging}>
                          <div
                            data-bar={node.id}
                            role="button"
                            tabIndex={0}
                            aria-label={`${node.name}: ${formatDate(node.start)} đến ${formatDate(node.end)}, ${statusSummary(node)}${done}`}
                            className={`${markClass(node, filtering)} ${context ? 'mark-context' : ''} group absolute z-10 overflow-hidden bg-(--st-bg) text-(--st-text) ${rights(node.id).edit ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} ${
                              isParent ? 'top-2.5 h-4 rounded-sm' : 'top-1.5 h-6 rounded-md'
                            } ${dragging ? 'ring-2 ring-focus' : ''}`}
                            style={{ left, width: barWidth }}
                            {...openKeys(node.id)}
                            onClick={(e) => {
                              // Chuột đã được xử lý ở pointerup; click này dành cho cảm ứng.
                              // Thanh chỉ xem không có thao tác kéo nên mọi cú bấm đều mở chi tiết.
                              const touch = (e.nativeEvent as globalThis.PointerEvent).pointerType === 'touch';
                              if (touch || !rights(node.id).edit) openDetail(node.id);
                            }}
                            {...dragProps(node, 'move')}
                          >
                            {/* Phần đã hoàn thành: dải đậm hơn nền, tính từ mép trái. */}
                            {percent !== null && (
                              <span
                                data-progress
                                aria-hidden
                                className="gantt-fill pointer-events-none absolute inset-y-0 left-0"
                                style={{ width: `${percent}%` }}
                              />
                            )}
                            {barWidth >= 18 && (
                              <span className="gantt-icons pointer-events-none absolute inset-y-0 left-0.5 flex items-center gap-0.5">
                                {node.urgentShown && barWidth >= 34 && (
                                  <Flame className="size-3.5 text-(--color-flag-urgent-border)" aria-hidden />
                                )}
                                <StatusIcon status={node.status} decorative />
                              </span>
                            )}
                            {rights(node.id).edit && (['start', 'end'] as const).map((side) => (
                              <span
                                key={side}
                                data-handle={side}
                                className={`absolute inset-y-0 w-1/4 max-w-2 cursor-ew-resize rounded-md group-hover:bg-surface/50 pointer-coarse:hidden ${
                                  side === 'start' ? 'left-0' : 'right-0'
                                }`}
                                {...dragProps(node, side)}
                              />
                            ))}
                          </div>
                        </Tooltip>
                        )}
                        {dated && dragging && (
                          <span
                            className="pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 rounded bg-ink px-1.5 py-0.5 text-[11px] whitespace-nowrap text-surface"
                            style={{ left: left + barWidth + 6 }}
                          >
                            {formatShort(node.start)} – {formatShort(node.end)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </FilterArea>
    </div>
  );
}
