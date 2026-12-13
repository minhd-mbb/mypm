import { Check, CircleCheckBig } from '../../../shared/ui/icons';
import type { Computed } from '../domain/types';
import { useCheckins } from '../store/checkins';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { useRole } from '../store/rights';
import { CheckInPopup } from './CheckInPopup';

/**
 * Nút ở ô cột Check-In, bấm thì mở popup check-in. Chưa check-in hôm nay thì ẩn, hiện khi trỏ vào dòng, khi focus
 * hoặc đang mở popup (cảm ứng luôn hiện). Đã check-in thì luôn hiện icon khác hình, tên đọc và tooltip nêu số lần. Mỗi mục có số lần riêng, mục cha không cộng dồn từ mục con.
 */
export function CheckInCell({
  node,
  onHistory,
  alwaysShown = false,
  labeled = false,
}: {
  node: Computed;
  onHistory: (id: string) => void;
  /** Không đợi trỏ vào mới hiện. */
  alwaysShown?: boolean;
  /** Nút có chữ, dùng trên card. */
  labeled?: boolean;
}) {
  const count = useCheckins((s) => s.counts[node.id] ?? 0);
  const checked = count > 0;
  const Icon = checked ? CircleCheckBig : Check;
  const times = `hôm nay đã check-in ${count} lần`;
  if (useRole() === 'viewer') return null;
  return (
    <CheckInPopup node={node} onHistory={onHistory} tooltip={checked ? `Hôm nay đã check-in ${count} lần` : 'Check-in'}>
      {labeled ? (
        <ToolbarButton
          aria-haspopup="dialog"
          aria-label={checked ? `Check-in ${node.name}: ${times}` : `Check-in ${node.name}`}
          icon={<Icon className="size-3.5" />}
        >
          Check-in
        </ToolbarButton>
      ) : (
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={checked ? `Check-in ${node.name}: ${times}` : `Check-in ${node.name}`}
        className={`inline-flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-ink/8 ${
          checked
            ? 'status-done text-(--st-border)'
            : alwaysShown
              ? 'text-muted'
              : 'text-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 pointer-coarse:opacity-100'
        }`}
      >
        <Icon className="size-4.5" aria-hidden />
      </button>
      )}
    </CheckInPopup>
  );
}
