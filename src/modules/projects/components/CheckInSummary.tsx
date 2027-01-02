import { useEffect, useState } from 'react';
import { formatDateTime } from '../../../shared/lib/dates';
import type { Computed } from '../domain/types';
import { useCheckins } from '../store/checkins';
import { fetchHistory } from '../sync/checkinApi';
import { CheckInCell } from './CheckInCell';
import { CheckInHistory } from './CheckInHistory';

/** Dòng Check-in trong khung chi tiết: nút check-in và lần gần nhất. Đặt `key` theo mục. */
export function CheckInSummary({ node }: { node: Computed }) {
  const count = useCheckins((s) => s.counts[node.id] ?? 0);
  /** Lần gần nhất; `null` là chưa lần nào, `undefined` là chưa biết. */
  const [last, setLast] = useState<string | null>();
  const [history, setHistory] = useState(false);
  /** Tăng khi đóng lịch sử, vì trong đó có thể đã xóa dòng. */
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    fetchHistory(node.id).then(
      ({ rows }) => active && setLast(rows[0]?.at ?? null),
      (error) => console.warn('Không tải được lần check-in gần nhất.', error),
    );
    return () => {
      active = false;
    };
  }, [node.id, count, version]);

  return (
    <div role="group" aria-label="Check-in">
      <span className="mb-1 block text-xs font-medium text-muted">Check-in</span>
      <div className="flex flex-wrap items-center gap-2">
        <CheckInCell node={node} onHistory={() => setHistory(true)} labeled />
        {last !== undefined && (
          <span className="text-xs text-secondary tabular-nums">
            {last === null ? 'Chưa check-in lần nào' : `Lần gần nhất ${formatDateTime(last)}`}
          </span>
        )}
      </div>
      {history && (
        <CheckInHistory
          node={node}
          onClose={() => {
            setHistory(false);
            setVersion((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}
