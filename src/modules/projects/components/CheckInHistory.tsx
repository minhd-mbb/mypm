import { Trash2, X } from '../../../shared/ui/icons';
import { useEffect, useRef, useState } from 'react';
import { formatDateTime } from '../../../shared/lib/dates';
import { Button } from '../../../shared/ui/Button';
import { Drawer } from '../../../shared/ui/Drawer';
import { EmptyState } from '../../../shared/ui/EmptyState';
import type { CheckIn } from '../domain/checkin';
import type { Computed } from '../domain/types';
import { deleteCheckIn, fetchHistory } from '../sync/checkinApi';
import { useCheckins } from '../store/checkins';
import { useRole } from '../store/rights';

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; rows: CheckIn[]; total: number };

/** Panel bên phải: các lần check-in của một mục (mới trước), xóa được từng dòng. */
export function CheckInHistory({ node, onClose }: { node: Computed; onClose: () => void }) {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [busy, setBusy] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState(false);
  const mounted = useRef(true);
  const removed = useCheckins((s) => s.removed);
  const readOnly = useRole() === 'viewer';

  const fetchRows = () => {
    setLoad({ status: 'loading' });
    fetchHistory(node.id).then(
      ({ rows, total }) => mounted.current && setLoad({ status: 'ready', rows, total }),
      (error) => {
        console.warn('Không tải được lịch sử check-in.', error);
        if (mounted.current) setLoad({ status: 'error' });
      },
    );
  };

  useEffect(() => {
    mounted.current = true;
    fetchRows();
    return () => {
      mounted.current = false;
    };
    // Mỗi mục một panel riêng (ListView đặt key theo mục).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const erase = async (row: CheckIn) => {
    setBusy(row.id);
    setDeleteError(false);
    try {
      await deleteCheckIn(row.id);
      removed(node.id, row.at);
      if (mounted.current) {
        setLoad((current) =>
          current.status === 'ready'
            ? { status: 'ready', rows: current.rows.filter((r) => r.id !== row.id), total: current.total - 1 }
            : current,
        );
      }
    } catch (error) {
      console.warn('Không xóa được lần check-in.', error);
      if (mounted.current) setDeleteError(true);
    } finally {
      if (mounted.current) setBusy(null);
    }
  };

  return (
    <Drawer open side="right" title={`Check-in: ${node.name}`} onClose={onClose}>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-bar px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{`Check-in: ${node.name}`}</h2>
        <Button variant="icon" size="sm" aria-label="Đóng" onClick={onClose}>
          <X className="size-5" aria-hidden />
        </Button>
      </header>
      <div className="flex-1 overflow-y-auto p-4">
        {load.status === 'loading' && <EmptyState tone="loading" title="Đang tải…" />}
        {load.status === 'error' && (
          <div role="alert" className="flex flex-col items-start gap-2 text-sm text-danger dark:text-red-300">
            Chưa tải được lịch sử.
            <Button size="sm" onClick={fetchRows}>
              Thử lại
            </Button>
          </div>
        )}
        {load.status === 'ready' && load.rows.length === 0 && <EmptyState title="Chưa có lần check-in nào" />}
        {load.status === 'ready' && load.rows.length > 0 && (
          <>
            {deleteError && (
              <p role="alert" className="mb-2 text-sm font-semibold text-danger dark:text-red-300">
                Chưa xóa được. Thử lại.
              </p>
            )}
            <table className="w-full table-fixed border-collapse text-sm">
              <thead className="text-[11px] text-slate-500 uppercase dark:text-slate-400">
                <tr className="text-left [&>th]:px-2 [&>th]:py-2 [&>th]:font-medium">
                  <th className="w-36">Ngày giờ</th>
                  <th>Ghi chú</th>
                  <th className="w-10">
                    <span className="sr-only">Xóa</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {load.rows.map((row) => (
                  <tr key={row.id} className="border-b border-line align-top">
                    <td className="px-2 py-2 whitespace-nowrap tabular-nums">{formatDateTime(row.at)}</td>
                    <td className="px-2 py-2 wrap-anywhere">{row.note}</td>
                    <td className="px-1 py-1 text-right">
                      {!readOnly && (
                        <Button
                          variant="icon"
                          size="sm"
                          aria-label={`Xóa lần check-in lúc ${formatDateTime(row.at)}`}
                          disabled={busy !== null}
                          onClick={() => void erase(row)}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {load.total > load.rows.length && (
              <p className="mt-2 text-xs text-muted">{`${load.rows.length} lần gần nhất / tổng ${load.total}`}</p>
            )}
          </>
        )}
      </div>
    </Drawer>
  );
}
