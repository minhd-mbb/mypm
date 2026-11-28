import { TYPE_LABEL, type ItemType } from '../domain/types';

export function OpenToButtons({ levels, onPick }: { levels: ItemType[]; onPick: (l: ItemType) => void }) {
  if (levels.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm">
      <span className="text-slate-500 dark:text-slate-400">Mở đến:</span>
      {levels.map((l) => (
        <button key={l} type="button" className="btn" onClick={() => onPick(l)}>
          {TYPE_LABEL[l]}
        </button>
      ))}
    </div>
  );
}
