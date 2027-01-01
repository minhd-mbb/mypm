import type { MouseEvent } from 'react';
import { Link, NavLink } from 'react-router';

export interface TabsProps {
  /** Tên của nhóm cho trình đọc màn hình. */
  label: string;
  /** Mỗi tab là một địa chỉ. `active` dùng khi các tab chỉ khác phần query; bỏ trống thì so theo đường dẫn. */
  items: { to: string; label: string; active?: boolean }[];
  /** Gọi trước khi chuyển; `event.preventDefault()` để ở lại. */
  onSelect?: (to: string, event: MouseEvent) => void;
  /** Bỏ đường kẻ dưới, khi hàng tab nằm trong đầu trang đã có đường kẻ. */
  bare?: boolean;
}

const tabClass = (active: boolean) =>
  `flex items-center border-b-2 px-3 py-2 text-sm whitespace-nowrap focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none focus-visible:ring-inset pointer-coarse:min-h-11 ${
    active ? 'border-primary font-semibold text-ink' : 'border-transparent text-secondary hover:text-ink'
  }`;

/** Hàng tab dựng bằng liên kết: mở thẳng, quay lại và bàn phím hoạt động sẵn. */
export function Tabs({ label, items, onSelect, bare = false }: TabsProps) {
  return (
    <nav aria-label={label} className={`flex gap-1 overflow-x-auto ${bare ? '' : 'border-b border-line'}`}>
      {items.map((item) =>
        item.active === undefined ? (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={(event) => onSelect?.(item.to, event)}
            className={({ isActive }) => tabClass(isActive)}
          >
            {item.label}
          </NavLink>
        ) : (
          <Link
            key={item.to}
            to={item.to}
            aria-current={item.active ? 'page' : undefined}
            onClick={(event) => onSelect?.(item.to, event)}
            className={tabClass(item.active)}
          >
            {item.label}
          </Link>
        ),
      )}
    </nav>
  );
}
