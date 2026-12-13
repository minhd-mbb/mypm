import { ChevronDown, ChevronRight } from '../../../shared/ui/icons';
import { formatShort, weekday } from '../../../shared/lib/dates';
import { Tooltip } from '../../../shared/ui/Tooltip';
import { isOpen, visibleRows, type GridRow, type JournalFilter, type Report } from '../domain/report';

const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const focus =
  'focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none';
const cell = 'border border-line-contrast';
/** Cấp càng cao chữ càng đậm. */
const WEIGHT: Record<GridRow['type'], string> = {
  space: 'font-bold uppercase text-xs',
  project: 'font-bold',
  epic: 'font-semibold',
  task: 'font-medium',
  subtask: '',
};

/**
 * Đường chấm nối cha con: mỗi cấp lùi 2 ký tự. Ô cuối là khuỷu rẽ vào hàng; các ô trước là đường dọc của cấp trên
 * còn anh em phía dưới.
 */
function TreeLines({ lines }: { lines: boolean[] }) {
  return lines.map((more, level) => {
    const elbow = level === lines.length - 1;
    return (
      <span key={level} aria-hidden="true" data-tree-line className="relative w-[2ch] shrink-0 self-stretch">
        {(elbow || more) && (
          <span
            className={`absolute top-0 left-[7px] border-l border-dotted border-line-contrast ${more ? 'bottom-0' : 'h-1/2'}`}
          />
        )}
        {elbow && <span className="absolute top-1/2 right-0 left-[7px] border-t border-dotted border-line-contrast" />}
      </span>
    );
  });
}

interface Props {
  report: Report;
  days: string[];
  today: string;
  filter: JournalFilter;
  /** Bấm ô, ngày hoặc tên công việc: nơi gọi quyết định bật hay tắt bộ lọc. */
  onFilter: (filter: JournalFilter) => void;
  /** Hàng người dùng đã tự mở hoặc đóng. */
  open: Record<string, boolean>;
  onToggle: (itemId: string, open: boolean) => void;
}

/** Ô có check-in trực tiếp: hình tròn nền màu, không viền. Ô chỉ cộng từ cấp dưới: số trơn. */
const DIRECT =
  'mx-auto size-7 rounded-full bg-selected font-bold text-selected-ink aria-pressed:bg-primary aria-pressed:text-inverse';
const ROLLED = 'h-7 w-full rounded text-ink hover:underline aria-pressed:font-bold aria-pressed:text-link aria-pressed:underline';

/** Bảng cây công việc × ngày: ô là số lần check-in của mục cùng mọi cấp dưới. */
export function CheckInGrid({ report, days, today, filter, onFilter, open, onToggle }: Props) {
  const edge = (day: string) => (day === today ? `${cell} border-x-2 border-x-primary` : cell);
  return (
    <div className="overflow-x-auto rounded-lg border border-line-contrast bg-surface">
      <table aria-label="Số lần check-in theo ngày" className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="bg-neutral text-[11px] text-inverse">
            <th scope="col" className="sticky left-0 z-10 w-72 min-w-56 bg-neutral px-3 py-2 text-left font-semibold uppercase">
              Công việc
            </th>
            {days.map((day) => (
              <th key={day} scope="col" className="min-w-9 border-l border-line-contrast p-0 font-semibold">
                <button
                  type="button"
                  aria-label={`Lọc nhật ký theo ngày ${formatShort(day)}`}
                  aria-pressed={filter.day === day && !filter.itemId}
                  className={`w-full cursor-pointer py-1.5 hover:bg-neutral-hover aria-pressed:bg-primary ${day === today ? 'bg-primary' : ''} ${focus}`}
                  onClick={() => onFilter({ day })}
                >
                  <span className="block">{WEEKDAY_SHORT[weekday(day)]}</span>
                  <span className="block tabular-nums">{day.slice(8)}</span>
                </button>
              </th>
            ))}
            <th scope="col" className="border-l border-line-contrast px-3 text-right font-semibold uppercase">
              Tổng
            </th>
          </tr>
        </thead>
        <tbody>
          {visibleRows(report.rows, open).map((row) => {
            const expanded = isOpen(row, open);
            const tone = row.depth === 0 ? 'bg-bar' : 'bg-surface';
            return (
              <tr key={row.itemId} className={tone}>
                <th scope="row" className={`sticky left-0 z-10 max-w-72 border-t border-line-contrast px-2 text-left font-normal ${tone}`}>
                  <div className="flex h-9 items-center">
                    <TreeLines lines={row.lines} />
                    {row.hasChildren ? (
                      <button
                        type="button"
                        aria-label={`${expanded ? 'Thu gọn' : 'Mở rộng'} ${row.name}`}
                        aria-expanded={expanded}
                        className={`mr-1 flex size-4 shrink-0 cursor-pointer items-center justify-center rounded border border-line-contrast text-ink hover:bg-hover ${focus}`}
                        onClick={() => onToggle(row.itemId, !expanded)}
                      >
                        {expanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
                      </button>
                    ) : (
                      <span className="mr-1 size-4 shrink-0" />
                    )}
                    <Tooltip content={row.path}>
                      <button
                        type="button"
                        aria-pressed={filter.itemId === row.itemId && !filter.day}
                        className={`min-w-0 cursor-pointer truncate text-left text-ink hover:underline aria-pressed:text-link aria-pressed:underline ${WEIGHT[row.type]} ${focus}`}
                        onClick={() => onFilter({ itemId: row.itemId })}
                      >
                        {row.name}
                      </button>
                    </Tooltip>
                  </div>
                </th>
                {days.map((day, index) => (
                  <td key={day} className={`p-0.5 text-center tabular-nums ${edge(day)} border-r-0 border-b-0`}>
                    {row.counts[index] === 0 ? (
                      <span className="text-muted">·</span>
                    ) : (
                      <button
                        type="button"
                        aria-label={`${row.name}, ${formatShort(day)}: ${row.counts[index]} lần`}
                        aria-pressed={filter.itemId === row.itemId && filter.day === day}
                        data-direct={row.direct[index]}
                        className={`flex cursor-pointer items-center justify-center ${row.direct[index] ? DIRECT : ROLLED} ${focus}`}
                        onClick={() => onFilter({ itemId: row.itemId, day })}
                      >
                        {row.counts[index]}
                      </button>
                    )}
                  </td>
                ))}
                <td className="border-t border-l border-line-contrast bg-bar px-3 text-right font-bold tabular-nums">
                  {row.total}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="h-9 bg-bar font-bold">
            <th scope="row" className="sticky left-0 z-10 border-t-2 border-line-contrast bg-bar px-3 text-left text-xs uppercase">
              Tổng
            </th>
            {days.map((day, index) => (
              <td key={day} className="border-t-2 border-l border-line-contrast text-center tabular-nums">
                {report.dayTotals[index]}
              </td>
            ))}
            <td className="border-t-2 border-l border-line-contrast px-3 text-right tabular-nums">{report.total}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
