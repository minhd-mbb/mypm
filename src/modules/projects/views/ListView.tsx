import { DateInput } from '../../../shared/ui/DateInput';
import { PercentSlider } from '../../../shared/ui/PercentSlider';
import { Toggle } from '../../../shared/ui/Toggle';
import { AddButton } from '../components/AddButton';
import { rowTone, StatusIcon, StatusLegend, TypeBadge, UrgentFlag } from '../components/common';
import { FilterArea } from '../components/FilterArea';
import { NumberInput } from '../components/NumberInput';
import { StatusLetters } from '../components/StatusLetters';
import { duration, formatDate } from '../../../shared/lib/dates';
import { branchRange, rowNumbers } from '../domain/outline';
import { MAX_DURATION, pathTo, progressPercent, type Tree } from '../domain/tree';
import { isClosed, STATUS_LABEL, type Computed, type Status } from '../domain/types';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { useProjectRoute } from '../routing';
import { OpenToButtons } from './OpenToButtons';
import { useOutline } from './useOutline';

/** Trạng thái cần chú ý: chữ ở cột Trạng thái của mục cuối nhánh in đậm. */
const ACTIVE: readonly Status[] = ['in_progress', 'pending'];

export function ListView({ tree }: { tree: Tree }) {
  const { rows, toggle, openTo, levels, empty, filtering } = useOutline('list', tree, 'epic');
  const { openDetail, scopeId } = useProjectRoute();
  const setDates = useData((s) => s.setDates);
  const setStart = useData((s) => s.setStart);
  const setProgress = useData((s) => s.setProgress);
  const setDuration = useData((s) => s.setDuration);
  const numbers = rowNumbers(rows.map((r) => r.node));
  // Nhánh đang chọn: nhánh mở bằng nút mũi tên sau cùng, nhớ theo phạm vi.
  const focusKey = scopeId ?? '';
  const focusId = useProjectsUi((s) => s.focus[focusKey] ?? null);
  const setFocus = useProjectsUi((s) => s.setFocus);
  const setFocusId = (id: string | null) => setFocus(focusKey, id);
  const range = branchRange(
    rows.map(({ node, depth, open }) => ({ id: node.id, depth, open })),
    focusId,
  );

  const flip = (node: Computed, open: boolean, byArrow: boolean) => {
    if (open) {
      // Đóng nhánh đang chọn hoặc một cấp trên của nó thì bỏ chọn.
      if (focusId && pathTo(tree.byId, focusId).some((p) => p.id === node.id)) setFocusId(null);
    } else if (byArrow) setFocusId(node.id);
    toggle(node);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <OpenToButtons
          levels={levels}
          onPick={(level) => {
            setFocusId(null);
            openTo(level);
          }}
        />
        <StatusLegend />
      </div>
      <FilterArea
        empty={empty}
        className="overflow-auto border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Chiều cao dòng cố định để đường kẻ ở phần trống khớp với dòng dữ liệu. */}
        <div className="@container flex min-h-full flex-col [--row-h:40px] md:min-w-[940px] pointer-coarse:[--row-h:56px] pointer-coarse:md:min-w-[1080px]">
          <table className="w-full table-fixed border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <tr className="text-center whitespace-nowrap uppercase [&>th]:px-2 [&>th]:py-2 [&>th]:font-medium">
                <th className="w-14 px-1.5! md:w-11">TT</th>
                <th>Công việc</th>
                <th className="hidden w-25 md:table-cell">Trạng thái</th>
                <th className="hidden w-32 md:table-cell pointer-coarse:w-59">Chuyển</th>
                <th className="w-19 px-1.5! md:w-38">Bắt đầu</th>
                <th className="w-19 px-1.5! md:w-38">Kết thúc</th>
                <th className="hidden w-16 px-1! md:table-cell">Số ngày</th>
                <th className="hidden w-15 md:table-cell">%</th>
                <th className="hidden w-18 px-1! md:table-cell">Tiến độ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ node, depth, open, expandable, context }, index) => {
                // Đang chọn nhánh thì chỉ nhóm của nó hiện thông tin từ cột Trạng thái, có khung bao.
                const inGroup = !!range && index >= range.from && index <= range.to;
                const detailed = !range || inGroup;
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
                const tone = rowTone(node, filtering);
                // Mục đã đóng gạch giữa tên; không gạch chân khi trỏ để khỏi mất nét gạch giữa.
                const struck = isClosed(node.status);
                // Chỉ mục cuối nhánh (không có con) được in đậm.
                const emphasized = !isParent && (ACTIVE.includes(node.status) || node.urgentShown);
                // Điện thoại chỉ hiển thị ngày; màn hình lớn sửa được, mục cha thì co giãn cấp dưới.
                const dateCell = (field: 'start' | 'end') => (
                  <td
                    className={`px-1.5 py-1 md:px-1 ${frame(field === 'end' ? 'max-md:border-r max-md:border-r-primary' : '')}`}
                  >
                    {detailed && (
                    <span className="text-xs tabular-nums md:hidden">{formatDate(node[field])}</span>
                    )}
                    {detailed && (
                      <DateInput
                        className="field field-quiet hidden w-full px-1! md:block"
                        aria-label={`${field === 'start' ? 'Bắt đầu' : 'Kết thúc'} của ${node.name}`}
                        value={node[field]}
                        min={field === 'end' ? node.start : undefined}
                        onCommit={(value) => {
                          if (field === 'start') setStart(node.id, value);
                          else setDates(node.id, node.start, value);
                        }}
                      />
                    )}
                  </td>
                );
                return (
                  <tr
                    key={node.id}
                    className={`group h-(--row-h) border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50 ${tone.row} ${context ? 'row-context' : ''}`}
                  >
                    <td className={`px-1.5 py-1 text-xs text-muted tabular-nums md:px-2 ${tone.row} ${frame('border-l border-l-primary')}`}>{numbers[node.id]}</td>
                    {/* Bấm chỗ trống để mở, đóng nhánh; bàn phím dùng nút mũi tên. */}
                    <td
                      className={`relative py-1 pr-2 ${expandable ? 'cursor-pointer' : ''} ${frame()}`}
                      onClick={(e) => {
                        if (expandable && !(e.target as HTMLElement).closest('button')) flip(node, open, false);
                      }}
                    >
                      <div className="flex items-center gap-1.5" style={{ paddingLeft: depth * 14 + 4 }}>
                        <Toggle open={open} hidden={!expandable} onClick={() => flip(node, open, true)} />
                        {/* Bảng hẹp thì bỏ nhãn cấp để tên còn đủ chỗ. */}
                        <span className="hidden sm:inline-flex md:@max-[999px]:hidden">
                          <TypeBadge type={node.type} />
                        </span>
                        <span className="inline-flex md:hidden">
                          <StatusIcon status={node.status} />
                        </span>
                        <button
                          type="button"
                          className={`min-w-0 cursor-pointer py-1 text-left max-md:truncate md:wrap-break-word hover:text-indigo-600 ${struck ? 'line-through' : 'hover:underline'} ${isParent ? 'font-medium' : ''} ${tone.name}`}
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
                      className={`hidden px-1 py-1 text-center text-[11px] uppercase md:table-cell ${emphasized ? 'font-bold' : 'font-normal'} ${frame()}`}
                    >
                      {detailed && STATUS_LABEL[node.status]}
                    </td>
                    <td className={`hidden px-1 py-1 md:table-cell ${frame()}`}>
                      {detailed && <StatusLetters node={node} />}
                    </td>
                    {dateCell('start')}
                    {dateCell('end')}
                    <td className={`hidden px-1 py-1 text-right tabular-nums md:table-cell ${frame()}`}>
                      {detailed && (
                        <NumberInput
                          className="field field-quiet w-full text-right"
                          aria-label={`Số ngày của ${node.name}`}
                          min={1}
                          max={MAX_DURATION}
                          value={duration(node.start, node.end)}
                          onCommit={(days) => setDuration(node.id, days)}
                        />
                      )}
                    </td>
                    <td className={`hidden px-1 py-1 text-right tabular-nums md:table-cell ${frame()}`}>
                      {!detailed ? null : percent === null ? (
                        <span aria-hidden className="pr-1 text-xs text-muted">
                          —
                        </span>
                      ) : isParent || node.status === 'cancelled' ? (
                        // Chỉ mục cuối nhánh chưa Cancelled mới chỉnh được.
                        <span className="pr-1">{`${percent}%`}</span>
                      ) : (
                        <PercentSlider
                          label={`% hoàn thành của ${node.name}`}
                          value={percent}
                          onCommit={(value) => setProgress(node.id, value)}
                        />
                      )}
                    </td>
                    <td className={`hidden px-2 py-1 md:table-cell ${frame('md:border-r md:border-r-primary')}`}>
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
                          className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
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
    </div>
  );
}
