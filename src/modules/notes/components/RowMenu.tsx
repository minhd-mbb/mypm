import { CornerLeftUp, MoreHorizontal, Pencil, Trash2 } from '../../../shared/ui/icons';
import { Menu } from '../../../shared/ui/Menu';

export interface RowMenuProps {
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRename: () => void;
  onMove: () => void;
  onRemove: () => void;
}

/** Menu `⋯` của một dòng; bấm chuột phải lên dòng mở cùng menu. */
export function RowMenu({ name, open, onOpenChange, onRename, onMove, onRemove }: RowMenuProps) {
  return (
    <Menu
      label={`Thao tác với ${name}`}
      align="end"
      open={open}
      onOpenChange={onOpenChange}
      trigger={
        <button
          type="button"
          aria-label={`Thao tác với ${name}`}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-secondary hover:bg-ink/8 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:size-11"
        >
          <MoreHorizontal className="size-4" />
        </button>
      }
      items={[
        { id: 'rename', label: 'Đổi tên', icon: Pencil, onSelect: onRename },
        { id: 'move', label: 'Chuyển tới…', icon: CornerLeftUp, onSelect: onMove },
        { id: 'remove', label: 'Xóa', icon: Trash2, tone: 'danger', onSelect: onRemove },
      ]}
    />
  );
}
