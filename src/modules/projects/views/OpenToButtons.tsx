import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { ToolbarTrack } from '../../../shared/ui/ToolbarTrack';
import { TYPE_LABEL, type ItemType } from '../domain/types';

interface Props {
  levels: ItemType[];
  onPick: (l: ItemType) => void;
  /** Cấp đang mở tới, được làm sáng. Không truyền thì các nút không có trạng thái. */
  active?: ItemType;
}

export function OpenToButtons({ levels, onPick, active }: Props) {
  if (levels.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="text-xs text-secondary">Mở đến:</span>
      <ToolbarTrack label="Mở đến">
        {levels.map((l) => (
          <ToolbarButton key={l} aria-pressed={active === undefined ? undefined : active === l} onClick={() => onPick(l)}>
            {TYPE_LABEL[l]}
          </ToolbarButton>
        ))}
      </ToolbarTrack>
    </div>
  );
}
