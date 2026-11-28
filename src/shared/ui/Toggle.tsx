import { ChevronRight } from 'lucide-react';

/** Nút mở, đóng một nhánh của cây. */
export function Toggle({ open, hidden, onClick }: { open: boolean; hidden?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={open ? 'Đóng nhánh' : 'Mở nhánh'}
      aria-expanded={open}
      className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${hidden ? 'invisible' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <ChevronRight className={`size-4 transition-transform ${open ? 'rotate-90' : ''}`} />
    </button>
  );
}
