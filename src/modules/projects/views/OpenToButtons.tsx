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
    <div className="flex flex-wrap items-center gap-1.5 text-sm">
      <span className="text-slate-500 dark:text-slate-400">Mở đến:</span>
      {levels.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={active === undefined ? undefined : active === l}
          className="btn aria-pressed:border-primary! aria-pressed:bg-selected! aria-pressed:font-semibold aria-pressed:text-selected-ink"
          onClick={() => onPick(l)}
        >
          {TYPE_LABEL[l]}
        </button>
      ))}
    </div>
  );
}
