import { GripVertical } from '../../../shared/ui/icons';
import type { ButtonHTMLAttributes, KeyboardEvent } from 'react';
import { Tooltip } from '../../../shared/ui/Tooltip';

/** Sự kiện con trỏ để kéo, do `useReorder` cấp. */
export type ReorderDragProps = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel'
>;

interface Props {
  /** Tên đọc cho trình đọc màn hình, ví dụ `Đổi thứ tự Task A`. */
  label: string;
  /** Mũi tên lên (`-1`) hoặc xuống (`1`) khi tay nắm đang được chọn. */
  onMove: (delta: -1 | 1) => void;
  dragProps?: ReorderDragProps;
  className?: string;
}

/** Tay nắm đổi thứ tự một mục: kéo bằng chuột, hoặc dùng mũi tên lên, xuống khi đang chọn. */
export function ReorderHandle({ label, onMove, dragProps, className = '' }: Props) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    // Không để trang cuộn theo mũi tên.
    event.preventDefault();
    onMove(event.key === 'ArrowUp' ? -1 : 1);
  };
  return (
    <Tooltip content="Kéo để đổi thứ tự, hoặc dùng mũi tên lên, xuống">
      <button
        type="button"
        aria-label={label}
        className={`inline-flex size-5 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted hover:bg-slate-200 active:cursor-grabbing pointer-coarse:hidden dark:hover:bg-slate-700 ${className}`}
        onKeyDown={onKeyDown}
        {...dragProps}
      >
        <GripVertical className="size-3.5" aria-hidden />
      </button>
    </Tooltip>
  );
}
