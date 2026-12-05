import type { MouseEvent } from 'react';
import { NavLink } from 'react-router';

export interface TabsProps {
  /** Tên của nhóm cho trình đọc màn hình. */
  label: string;
  /** Mỗi tab là một địa chỉ. */
  items: { to: string; label: string }[];
  /** Gọi trước khi chuyển; `event.preventDefault()` để ở lại. */
  onSelect?: (to: string, event: MouseEvent) => void;
}

/** Hàng tab dựng bằng liên kết: mở thẳng, quay lại và bàn phím hoạt động sẵn. */
export function Tabs({ label, items, onSelect }: TabsProps) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={(event) => onSelect?.(item.to, event)}
          className={({ isActive }) =>
            `flex items-center border-b-2 px-3 py-2 text-sm whitespace-nowrap focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none focus-visible:ring-inset pointer-coarse:min-h-11 ${
              isActive ? 'border-primary font-semibold text-ink' : 'border-transparent text-secondary hover:text-ink'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
