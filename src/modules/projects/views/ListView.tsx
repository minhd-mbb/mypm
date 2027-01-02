import { ArrowDown, ArrowUp, CornerLeftUp, Folder, SquareDashed } from '../../../shared/ui/icons';
import { treeGuides } from '../../../shared/lib/treeGuides';
import { TreeGuides } from '../../../shared/ui/TreeGuides';
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { DateInput } from '../../../shared/ui/DateInput';
import { PercentSlider } from '../../../shared/ui/PercentSlider';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { AddButton } from '../components/AddButton';
import { DaysInput } from '../components/DaysInput';
import { rowTone, StatusIcon, StatusLegend, StatusPill, TypeBadge, UrgentFlag } from '../components/common';
import { FilterArea } from '../components/FilterArea';
import { CheckInCell } from '../components/CheckInCell';
import { CheckInHistory } from '../components/CheckInHistory';
import { ReorderHandle } from '../components/ReorderHandle';
import { StatusLetters } from '../components/StatusLetters';
import { useRightsOf } from '../store/rights';
import { dayCount, formatDate } from '../../../shared/lib/dates';
import { branchRange, rowNumbers } from '../domain/outline';
import { nextSort, sortTree, type SortKey } from '../domain/sort';
import { progressPercent, type Tree } from '../domain/tree';
import { isClosed, type Status } from '../domain/types';
import { useCheckinToday } from '../store/useCheckinToday';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { useProjectRoute } from '../routing';
import { ExportButton } from '../components/ExportButton';
import { DependencyButton } from '../components/DependencyButton';
import { useLock } from '../store/useLock';
import { OpenToButtons } from './OpenToButtons';
import type { LocateState } from './useShowInList';
import { useOutline } from './useOutline';
import { REORDER_AREA, REORDER_ROW, useReorder } from './useReorder';

/** Thời gian tô sáng dòng vừa được đưa tới. */
const LOCATE_MS = 3000;

/** Trạng thái cần chú ý: chữ ở cột Trạng thái của mục cuối nhánh in đậm. */
const ACTIVE: readonly Status[] = ['in_progress', 'pending'];

export function ListView({ tree: ranked }: { tree: Tree }) {
  const sort = useProjectsUi((s) => s.listSort);
  const setSort = useProjectsUi((s) => s.setListSort);
  const tree = useMemo(() => sortTree(ranked, sort), [ranked, sort]);
  const { rows: outlineRows, toggle, openTo, levels, empty, filtering, openLevel, visibleRoots, childrenOf, isContext } = useOutline('list', tree, 'epic');
  const { openDetail, scopeId, setScope, itemId } = useProjectRoute();
  const folder = useProjectsUi((s) => s.folder);
  const setFolder = useProjectsUi((s) => s.setFolder);
  const lockId = useLock();
  const current = scopeId ? tree.byId[scopeId] : undefined;
  // Folder mode: một cấp ngay dưới node đang đứng, không đóng mở.
  const rows = folder
    ? (current ? childrenOf(current.id) : visibleRoots).map((id) => ({
        node: tree.byId[id],
        depth: 0,
        open: false,
        expandable: false,
        context: isContext(id),
      }))
    : outlineRows;
  const setDates = useData((s) => s.setDates);
  const setStart = useData((s) => s.setStart);
  const setProgress = useData((s) => s.setProgress);
  const setDuration = useData((s) => s.setDuration);
  const numbers = rowNumbers(rows.map((r) => r.node));
  const guides = treeGuides(rows.map((r) => r.depth));
  const reorder = useReorder(tree, rows);
  const rights = useRightsOf();
  useCheckinToday();
  const wanted = (useLocation().state as LocateState | null)?.locate ?? null;
  /** Dòng được đưa tới từ màn hình khác, tô sáng một lúc. */
  const [located, setLocated] = useState(wanted);
  useEffect(() => {
    if (!located) return;
    document.querySelector(`tr[${REORDER_ROW}="${CSS.escape(located)}"]`)?.scrollIntoView?.({ block: 'center' });
    const timer = setTimeout(() => setLocated(null), LOCATE_MS);
    return () => clearTimeout(timer);
  }, [located]);
  /** Mục đang xem lịch sử check-in (panel bên phải). */
  const [historyFor, setHistoryFor] = useState<string | null>(null);
  const historyNode = historyFor ? tree.byId[historyFor] : undefined;
  // Sang xem mục khác thì đóng lịch sử, để nó không che khung chi tiết đã đổi nội dung.
  useEffect(() => setHistoryFor(null), [itemId]);
  // Mục bị xóa trong lúc xem lịch sử: đóng panel.
  useEffect(() => {
    if (historyFor && !historyNode) setHistoryFor(null);
  }, [historyFor, historyNode]);
  // Nhánh đang khoanh: chọn bằng nút đầu tên, nhớ theo phạm vi.
  const focusKey = scopeId ?? '';
  const focusId = useProjectsUi((s) => s.focus[focusKey] ?? null);
  const setFocus = useProjectsUi((s) => s.setFocus);
  const setFocusId = (id: string | null) => setFocus(focusKey, id);
  const range = folder
    ? null
    : branchRange(
        rows.map(({ node, depth, expandable }) => ({ id: node.id, depth, expandable })),
        focusId,
      );

  /** Tiêu đề cột bấm để sort: tăng → giảm → bỏ. */
  const sortHead = (key: SortKey, label: string, className: string) => {
    const dir = sort?.key === key ? sort.dir : undefined;
    const Arrow = dir === 'desc' ? ArrowDown : ArrowUp;
    return (
      <th className={className} aria-sort={dir && (dir === 'asc' ? 'ascending' : 'descending')}>
        <button
          type="button"
          className={`inline-flex max-w-full cursor-pointer items-center justify-center gap-0.5 font-medium uppercase hover:text-ink focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${dir ? 'text-ink' : ''}`}
          onClick={() => setSort(nextSort(sort, key))}
        >
          {label}
          {dir && <Arrow className="size-3 shrink-0" aria-hidden />}
        </button>
      </th>
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="ui-view-toolbar flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          {folder ? (
            <>
              <ToolbarButton
                icon={<CornerLeftUp className="size-3.5" aria-hidden />}
                disabled={!current || current.id === lockId}
                onClick={() => setScope(current?.parentId ?? null)}
              >
                Lên một cấp
              </ToolbarButton>
              {current && <AddButton node={current} className="opacity-100!" />}
            </>
          ) : (
            <OpenToButtons
              levels={levels}
              active={openLevel}
              onPick={(level) => {
                setFocusId(null);
                openTo(level);
              }}
            />
          )}
          <ExportButton
            name="danh-sach"
            rows={() => rows.map(({ node, depth }) => ({ node, depth, no: numbers[node.id] ?? '' }))}
          />
          <DependencyButton />
          <ToolbarButton
            icon={<Folder className="size-3.5" aria-hidden />}
            aria-pressed={folder}
            onClick={() => setFolder(!folder)}
          >
            Folder mode
          </ToolbarButton>
        </div>
        <StatusLegend />
      </div>
      <FilterArea
        empty={empty}
        // Vùng cuộn là container: cột phụ ẩn theo bề rộng nhìn thấy được, kể cả khi khung chi tiết ghim bên cạnh.
        className="@container overflow-auto border-t border-line bg-surface"
      >
        {/* Chiều cao dòng cố định để đường kẻ ở phần trống khớp với dòng dữ liệu. */}
        <div {...{ [REORDER_AREA]: '' }} className="flex min-h-full flex-col [--row-h:40px] md:min-w-[600px] pointer-coarse:[--row-h:56px] pointer-coarse:md:min-w-[712px]">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-bar text-[11px] text-muted">
              <tr className="text-center whitespace-nowrap uppercase [&>th]:px-2 [&>th]:py-2 [&>th]:font-medium">
                <th className="w-14 px-1.5! md:w-10">TT</th>
                {!folder && <th aria-label="Khoanh nhánh" className="w-8 px-0!" />}
                {sortHead('name', 'Công việc', '')}
                {sortHead('status', 'Trạng thái', 'hidden w-22 px-1! md:table-cell')}
                <th className="hidden w-31 px-1! md:table-cell pointer-coarse:w-59">Chuyển</th>
                <th className="hidden w-15 px-0.5! md:table-cell md:@max-[819px]:hidden">Check-In</th>
                {sortHead('start', 'Bắt đầu', 'w-19 px-1.5! md:w-27 md:@max-[819px]:hidden')}
                {sortHead('end', 'Kết thúc', 'w-19 px-1.5! md:w-27')}
                {sortHead('days', 'Số ngày', 'hidden w-14 px-0.5! md:table-cell md:@max-[939px]:hidden')}
                {sortHead('percent', '%', 'hidden w-13 px-1! md:table-cell md:@max-[819px]:hidden')}
                <th className="hidden w-14 px-0.5! md:table-cell md:@max-[939px]:hidden">Tiến độ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ node, open, expandable, context }, index) => {
                const { dropLine, draggedRows } = reorder;
                const dropEdge = dropLine?.index === index ? dropLine.edge : null;
                const beingDragged = !!draggedRows && index >= draggedRows.from && index <= draggedRows.to;
                // Folder mode: bấm chỗ trống là đi vào trong; Subtask không có cấp dưới.
                const enterable = folder && node.type !== 'subtask';
                // Đang khoanh nhánh thì chỉ nhóm của nó hiện thông tin từ cột Trạng thái, có khung bao.
                const inGroup = !!range && index >= range.from && index <= range.to;
                const detailed = !range || inGroup;
                const framed = !!range && node.id === focusId;
                const frame = (side = '') =>
                  inGroup
                    ? [
                        index === range.from && 'border-t border-t-primary',
                        index === range.to && 'border-b border-b-primary',
                        side,
                      ]
                        .filter(Boolean)
                        .join(' ')
                    : '';
                const isParent = node.childIds.length > 0;
                const percent = progressPercent(node);
                const { edit } = rights(node.id);
                const tone = rowTone(node, filtering);
                // Mục đã đóng gạch giữa tên; không gạch chân khi trỏ để khỏi mất nét gạch giữa.
                const struck = isClosed(node.status);
                // Chỉ mục cuối nhánh (không có con) được in đậm.
                const emphasized = !isParent && (ACTIVE.includes(node.status) || node.urgentShown);
                // Điện thoại chỉ hiển thị ngày; màn hình lớn sửa được, mục cha thì co giãn cấp dưới.
                const dateCell = (field: 'start' | 'end') => (
                  <td
                    className={`px-1.5 py-1 text-center md:px-0.5 ${field === 'start' ? 'md:@max-[819px]:hidden' : ''} ${frame(field === 'end' ? 'max-md:border-r max-md:border-r-primary md:@max-[819px]:border-r md:@max-[819px]:border-r-primary' : '')}`}
                  >
                    {detailed && (
                    <span className="text-xs tabular-nums md:hidden">{formatDate(node[field])}</span>
                    )}
                    {detailed && (
                      <DateInput
                        className="field field-quiet date-center hidden w-full px-1! md:block"
                        aria-label={`${field === 'start' ? 'Bắt đầu' : 'Kết thúc'} của ${node.name}`}
                        value={node[field] ?? ''}
                        // Ngày của mục cha tính từ cấp con: không xóa, thiếu ngày thì không có gì để co giãn.
                        allowEmpty={!isParent}
                        disabled={!edit || (isParent && !(node.start && (field === 'start' || node.end)))}
                        min={field === 'end' ? node.start : undefined}
                        onCommit={(value) => {
                          if (field === 'start') setStart(node.id, value);
                          else setDates(node.id, node.start, value || undefined);
                        }}
                      />
                    )}
                  </td>
                );
                return (
                  <tr
                    key={node.id}
                    {...{ [REORDER_ROW]: node.id }}
                    data-drop={dropEdge ?? undefined}
                    data-located={node.id === located ? '' : undefined}
                    aria-current={node.id === itemId ? 'true' : undefined}
                    // Bấm bất cứ đâu trên dòng ngoài khung thì bỏ khung; thao tác của cú bấm vẫn chạy sau đó.
                    onClickCapture={() => {
                      if (range && !inGroup) setFocusId(null);
                    }}
                    // Folder mode: bấm chỗ trống ở cột nào cũng đi vào. Bỏ qua ô nhập, nút và bảng nổi mở từ dòng.
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (!enterable || !e.currentTarget.contains(target)) return;
                      if (!target.closest('button, input, select, textarea, a, label')) setScope(node.id);
                    }}
                    className={`group h-(--row-h) ${enterable ? 'cursor-pointer' : ''} border-b border-line hover:bg-hover ${tone.row} ${context ? 'row-context' : ''} ${beingDragged ? 'opacity-50' : ''} ${node.id === located || node.id === itemId ? '[&>td]:bg-selected/25! [&>td:first-child]:shadow-[inset_3px_0_0_0_var(--color-primary)]' : ''} ${dropEdge === 'top' ? '[&>td]:shadow-[inset_0_2px_0_0_var(--color-primary)]' : ''} ${dropEdge === 'bottom' ? '[&>td]:shadow-[inset_0_-2px_0_0_var(--color-primary)]' : ''}`}
                  >
                    <td className={`relative px-1.5 py-1 text-xs text-muted tabular-nums md:px-2 ${tone.row} ${frame('border-l border-l-primary')}`}>
                      {/* Tay nắm nổi ở mép trái ô, hiện khi trỏ vào dòng hoặc khi được chọn bằng bàn phím. */}
                      {!sort && reorder.canMove(node.id) && (
                        <ReorderHandle
                          label={`Đổi thứ tự ${node.name}`}
                          onMove={(delta) => reorder.move(node.id, delta)}
                          dragProps={reorder.dragProps(node.id)}
                          className="absolute top-1/2 left-0 -translate-y-1/2 bg-surface opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                        />
                      )}
                      {numbers[node.id]}
                    </td>
                    {!folder && (
                      <td className={`py-1 text-center ${tone.row} ${frame()}`}>
                        {expandable && (
                          <Tooltip content="Khoanh nhánh">
                            <button
                              type="button"
                              aria-label="Khoanh nhánh"
                              aria-pressed={framed}
                              className={`inline-flex size-6 cursor-pointer items-center justify-center rounded-lg hover:bg-letter ${framed ? 'bg-selected text-selected-ink' : 'text-muted'}`}
                              onClick={() => setFocusId(framed ? null : node.id)}
                            >
                              <SquareDashed className="size-4" aria-hidden />
                            </button>
                          </Tooltip>
                        )}
                      </td>
                    )}
                    {/* Bấm chỗ trống để mở, đóng nhánh; bàn phím dùng nút mũi tên. */}
                    <td
                      className={`relative py-1 pr-2 ${expandable ? 'cursor-pointer' : ''} ${frame()}`}
                      onClick={(e) => {
                        if (expandable && !(e.target as HTMLElement).closest('button')) toggle(node);
                      }}
                    >
                      <div className="flex items-center gap-1.5 pl-1">
                        {folder ? (
                          <Folder className="mx-1 size-4 shrink-0 text-muted" aria-hidden />
                        ) : (
                          <TreeGuides
                            {...guides[index]}
                            open={expandable ? open : undefined}
                            onToggle={() => toggle(node)}
                            label={node.name}
                            offset={4}
                          />
                        )}
                        {/* Bảng hẹp thì bỏ nhãn cấp để tên còn đủ chỗ. */}
                        <span className="hidden sm:inline-flex md:@max-[999px]:hidden">
                          <TypeBadge type={node.type} />
                        </span>
                        <span className="inline-flex md:hidden">
                          <StatusIcon status={node.status} />
                        </span>
                        <button
                          type="button"
                          data-row-name
                          className={`min-w-0 cursor-pointer py-1 text-left max-md:truncate md:wrap-break-word hover:text-link ${struck ? 'line-through' : 'hover:underline'} ${isParent ? 'font-medium' : ''} ${tone.name}`}
                          onClick={() => openDetail(node.id)}
                        >
                          {node.name}
                        </button>
                        <span className="ml-auto inline-flex 2xl:hidden">
                          <UrgentFlag node={node} compact />
                        </span>
                        <span className="ml-auto hidden 2xl:inline-flex">
                          <UrgentFlag node={node} />
                        </span>
                        {/* Chuột: nút nổi trên mép ô nên không lấy chỗ của tên; cảm ứng: nằm trong dòng. */}
                        <AddButton
                          node={node}
                          className="pointer-fine:absolute pointer-fine:top-1/2 pointer-fine:right-0.5 pointer-fine:-translate-y-1/2 pointer-fine:bg-surface pointer-fine:shadow-sm"
                        />
                      </div>
                    </td>
                    <td
                      className={`hidden px-0.5 py-1 text-center text-[11px] md:table-cell ${emphasized ? 'font-bold' : 'font-normal'} ${frame()}`}
                    >
                      {detailed && <StatusPill status={node.status} weight={emphasized ? 'bold' : 'normal'} />}
                    </td>
                    <td className={`hidden px-0.5 py-1 text-center md:table-cell ${frame()}`}>
                      {detailed && <StatusLetters node={node} />}
                    </td>
                    <td className={`hidden px-1 py-1 text-center md:table-cell md:@max-[819px]:hidden ${frame()}`}>
                      {detailed && <CheckInCell node={node} onHistory={setHistoryFor} />}
                    </td>
                    {dateCell('start')}
                    {dateCell('end')}
                    <td className={`hidden px-1 py-1 text-center tabular-nums md:table-cell md:@max-[939px]:hidden ${frame()}`}>
                      {detailed && (
                        <DaysInput
                          label={`Số ngày của ${node.name}`}
                          value={dayCount(node.start, node.end)}
                          disabled={!edit || !node.start || (isParent && !node.end)}
                          onCommit={(days) => setDuration(node.id, days)}
                        />
                      )}
                    </td>
                    <td className={`hidden px-1 py-1 text-right tabular-nums md:table-cell md:@max-[819px]:hidden ${frame('md:@max-[939px]:border-r md:@max-[939px]:border-r-primary')}`}>
                      {!detailed ? null : percent === null ? (
                        <span aria-hidden className="pr-1 text-xs text-muted">
                          —
                        </span>
                      ) : isParent || node.status === 'cancelled' ? (
                        // Chỉ mục cuối nhánh chưa Cancelled mới chỉnh được.
                        <span className="pr-1">{`${percent}%`}</span>
                      ) : (
                        <PercentSlider
                          disabled={!edit}
                          label={`% hoàn thành của ${node.name}`}
                          value={percent}
                          onCommit={(value) => setProgress(node.id, value)}
                        />
                      )}
                    </td>
                    <td className={`hidden px-1 py-1 md:table-cell md:@max-[939px]:hidden ${frame('md:border-r md:border-r-primary')}`}>
                      {!detailed ? null : percent === null ? (
                        <span role="img" aria-label="Không có mục nào để tính tiến độ" className="text-xs text-muted">
                          —
                        </span>
                      ) : (
                        <div
                          role="progressbar"
                          aria-label={`Tiến độ của ${node.name}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={percent}
                          className="h-1.5 overflow-hidden rounded-full bg-letter"
                        >
                          <div className="h-full rounded-full bg-green-600" style={{ width: `${percent}%` }} />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div aria-hidden="true" data-list-filler className="list-filler flex-1" />
        </div>
      </FilterArea>
      {historyNode && <CheckInHistory key={historyNode.id} node={historyNode} onClose={() => setHistoryFor(null)} />}
    </div>
  );
}
