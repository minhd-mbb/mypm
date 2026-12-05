import { CircleCheck, CircleCheckBig } from 'lucide-react';
import type { Computed } from '../domain/types';
import { useCheckins } from '../store/checkins';
import { useRole } from '../store/rights';
import { CheckInPopup } from './CheckInPopup';

/**
 * Nút ở ô cột Check-In, bấm thì mở popup check-in. Đã check-in hôm nay thì đổi hình icon (không chỉ đổi màu),
 * tên đọc và tooltip nêu số lần. Mỗi mục có số lần riêng, mục cha không cộng dồn từ mục con.
 */
export function CheckInCell({ node, onHistory }: { node: Computed; onHistory: (id: string) => void }) {
  const count = useCheckins((s) => s.counts[node.id] ?? 0);
  const checked = count > 0;
  const Icon = checked ? CircleCheckBig : CircleCheck;
  const times = `hôm nay đã check-in ${count} lần`;
  if (useRole() === 'viewer') return null;
  return (
    <CheckInPopup node={node} onHistory={onHistory} tooltip={checked ? `Hôm nay đã check-in ${count} lần` : 'Check-in'}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={checked ? `Check-in ${node.name}: ${times}` : `Check-in ${node.name}`}
        className={`inline-flex size-7 cursor-pointer items-center justify-center rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 ${
          checked ? 'status-done text-(--st-border)' : 'text-muted'
        }`}
      >
        <Icon className="size-4.5" aria-hidden />
      </button>
    </CheckInPopup>
  );
}
