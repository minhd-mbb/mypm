import { DateInput } from '../../../shared/ui/DateInput';
import { Toggle } from '../../../shared/ui/Toggle';
import { StatusDot, StatusLegend, StatusSelect, TypeBadge } from '../components/common';
import { duration, formatDate } from '../../../shared/lib/dates';
import type { Tree } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectRoute } from '../routing';
import { OpenToButtons } from './OpenToButtons';
import { useOutline } from './useOutline';

export function ListView({ tree }: { tree: Tree }) {
  const { rows, toggle, openTo, levels } = useOutline('list', tree, 'epic');
  const { openDetail } = useProjectRoute();
  const { update, setDates } = useData();

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2">
        <OpenToButtons levels={levels} onPick={openTo} />
        <StatusLegend />
      </div>
      <div className="min-h-0 flex-1 overflow-auto border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full table-fixed border-collapse text-sm md:min-w-[1060px]">
          <thead className="sticky top-0 z-10 bg-slate-100 text-left text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:font-medium">
              <th>Tên</th>
              <th className="hidden w-40 md:table-cell">Trạng thái</th>
              <th className="w-24 md:w-40">Bắt đầu</th>
              <th className="w-24 md:w-40">Kết thúc</th>
              <th className="hidden w-20 text-right md:table-cell">Số ngày</th>
              <th className="hidden w-36 md:table-cell">Tiến độ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ node, depth, open }) => {
              const isParent = node.childIds.length > 0;
              const percent = Math.round((node.doneLeaves / node.totalLeaves) * 100);
              // Điện thoại và mục cha chỉ hiển thị ngày; mục cuối nhánh sửa được trên màn hình lớn.
              const dateCell = (field: 'start' | 'end') => (
                <td className="px-3 py-1">
                  <span
                    className={`text-xs tabular-nums md:text-sm ${isParent ? '' : 'md:hidden'}`}
                    title={isParent ? 'Tính từ các mục con' : undefined}
                  >
                    {formatDate(node[field])}
                  </span>
                  {!isParent && (
                    <DateInput
                      className="field hidden w-full md:block"
                      aria-label={`${field === 'start' ? 'Bắt đầu' : 'Kết thúc'} của ${node.name}`}
                      value={node[field]}
                      min={field === 'end' ? node.start : undefined}
                      onCommit={(value) => {
                        if (field === 'start') setDates(node.id, value, value > node.end ? value : node.end);
                        else setDates(node.id, node.start, value);
                      }}
                    />
                  )}
                </td>
              );
              return (
                <tr
                  key={node.id}
                  className="border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <td className="py-1 pr-2">
                    <div className="flex items-center gap-1.5" style={{ paddingLeft: depth * 14 + 4 }}>
                      <Toggle open={open} hidden={!isParent} onClick={() => toggle(node)} />
                      <span className="hidden sm:inline-flex">
                        <TypeBadge type={node.type} />
                      </span>
                      <span className="inline-flex md:hidden">
                        <StatusDot status={node.status} />
                      </span>
                      <button
                        type="button"
                        className={`min-w-0 cursor-pointer truncate py-1 text-left hover:text-indigo-600 hover:underline ${isParent ? 'font-medium' : ''}`}
                        title={node.name}
                        onClick={() => openDetail(node.id)}
                      >
                        {node.name}
                      </button>
                    </div>
                  </td>
                  <td className="hidden px-3 py-1 md:table-cell">
                    <StatusSelect
                      value={node.status}
                      disabled={isParent}
                      onChange={(status) => update(node.id, { status })}
                    />
                  </td>
                  {dateCell('start')}
                  {dateCell('end')}
                  <td className="hidden px-3 py-1 text-right tabular-nums md:table-cell">
                    {duration(node.start, node.end)}
                  </td>
                  <td className="hidden px-3 py-1 md:table-cell">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div className="h-full rounded-full bg-green-600" style={{ width: `${percent}%` }} />
                      </div>
                      <span className="w-9 text-right text-xs text-slate-500 tabular-nums">{percent}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
