import type { TreeGuide } from '../../../shared/lib/treeGuides';
import { TreeGuides } from '../../../shared/ui/TreeGuides';
import type { Item } from '../domain/types';
import { TypeBadge } from './common';

export interface TreeRowProps {
  node: Pick<Item, 'name' | 'type'>;
  guide: TreeGuide;
  /** Mục mở được: đang mở hay đóng. */
  open?: boolean;
  onToggle?: () => void;
  /** Khoảng cách từ mép trái của dòng (dòng phải `relative`) tới cây, px. */
  offset?: number;
  /** Hiện nhãn cấp trước tên. */
  badge?: boolean;
  nameClass?: string;
  onPick: () => void;
  /** Nút tên đang được chọn. */
  pressed?: boolean;
  disabled?: boolean;
  /** Lý do không chọn được, hiện khi trỏ. */
  hint?: string;
  /** Focus bàn phím thì tên bị cắt hiện đủ, đè sang phần bên phải (`title` chỉ giúp người dùng chuột). */
  revealOnFocus?: boolean;
}

/** Một dòng của cây thư mục: đường kẻ, dấu `+`/`−`, nhãn cấp, tên. Dùng chung cho Gantt và popup chọn mục. */
export function TreeRow({ node, guide, open, onToggle, offset, badge, nameClass = '', onPick, pressed, disabled, hint, revealOnFocus }: TreeRowProps) {
  return (
    <>
      <TreeGuides {...guide} open={open} onToggle={onToggle} label={node.name} offset={offset} />
      {badge && <TypeBadge type={node.type} />}
      <button
        type="button"
        data-pick
        aria-pressed={pressed}
        disabled={disabled}
        className={`min-w-0 cursor-pointer truncate text-left text-sm hover:underline disabled:cursor-default disabled:no-underline disabled:opacity-45 ${revealOnFocus ? 'focus-visible:relative focus-visible:z-10 focus-visible:shrink-0 focus-visible:bg-surface' : ''} ${nameClass}`}
        title={hint ?? node.name}
        onClick={onPick}
      >
        {node.name}
      </button>
    </>
  );
}
