import { Plus } from './icons';
import { Tooltip } from './Tooltip';

export interface PlusButtonProps {
  tip: string;
  label: string;
  className?: string;
  onClick: () => void;
}

/** Nút +: hiện khi trỏ vào vùng mang lớp `group` hoặc khi focus; trên cảm ứng luôn hiện. */
export function PlusButton({ tip, label, className = '', onClick }: PlusButtonProps) {
  return (
    <Tooltip content={tip}>
      <button
        type="button"
        aria-label={label}
        className={`inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-secondary opacity-0 group-hover:opacity-100 hover:bg-hover hover:text-ink focus:opacity-100 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:size-8 pointer-coarse:opacity-100 ${className}`}
        // Không để bấm nút làm mở nhánh, kéo nút hoặc mở chi tiết của mục.
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </Tooltip>
  );
}
