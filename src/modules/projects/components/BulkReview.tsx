import { dayCount, formatDate } from '../../../shared/lib/dates';
import { Dialog } from '../../../shared/ui/Dialog';
import type { BulkRow } from '../domain/bulk';
import { TYPE_LABEL } from '../domain/types';

interface Props {
  rows: BulkRow[];
  /** Lỗi của cả danh sách (quá nhiều dòng). */
  problem: string | null;
  /** Lý do lần tạo vừa rồi không thành công. */
  failure: string | null;
  creating: boolean;
  onBack: () => void;
  onCreate: () => void;
}

/** Cho xem cách ứng dụng hiểu danh sách trước khi ghi vào database. */
export function BulkReview({ rows, problem, failure, creating, onBack, onCreate }: Props) {
  const bad = rows.filter((row) => row.error).length;
  const message = [problem, bad ? `Có ${bad} dòng lỗi. Bấm Sửa lại để chỉnh.` : null].filter(Boolean).join(' ');
  return (
    <Dialog
      open
      size="lg"
      title="Phân tích danh sách"
      onClose={onBack}
      dismissible={!creating}
      actions={[
        { label: 'Sửa lại', disabled: creating, closeOnClick: true },
        {
          label: `Tạo ${rows.length} mục`,
          variant: 'primary',
          disabled: bad > 0 || problem !== null || rows.length === 0,
          loading: creating,
          closeOnClick: false,
          onClick: onCreate,
        },
      ]}
    >
      {(message || failure) && (
        <p role="alert" className="mb-2 text-sm font-semibold text-danger dark:text-red-300">
          {failure ?? message}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-md text-left text-sm">
          <thead className="text-[11px] font-semibold text-secondary">
            <tr>
              {['Dòng', 'Cấp', 'Tiêu đề', 'Bắt đầu', 'Kết thúc', 'Số ngày'].map((head) => (
                <th key={head} className="px-2 py-1 whitespace-nowrap">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              // Mục có cấp dưới sẽ hiển thị ngày tính từ cấp dưới.
              const { start, end } = row.rolled ?? row;
              return (
                <tr key={row.line} className={`border-t border-line align-top ${row.error ? 'bg-danger/10' : ''}`}>
                  <td className="px-2 py-1 tabular-nums">{row.line}</td>
                  <td className="px-2 py-1">{row.type ? TYPE_LABEL[row.type] : '—'}</td>
                  <td className="px-2 py-1" style={{ paddingLeft: 8 + row.depth * 16 }}>
                    <span className="break-words">{row.name || '(trống)'}</span>
                    {row.error && (
                      <span className="block text-xs font-semibold text-danger dark:text-red-300">{row.error}</span>
                    )}
                    {row.rolled && !row.error && (
                      <span className="block text-xs text-muted">Ngày tính theo cấp dưới</span>
                    )}
                  </td>
                  <td className="px-2 py-1 whitespace-nowrap tabular-nums">{row.error ? '—' : formatDate(start)}</td>
                  <td className="px-2 py-1 whitespace-nowrap tabular-nums">{row.error ? '—' : formatDate(end)}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{row.error ? '—' : (dayCount(start, end) ?? '—')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Dialog>
  );
}
