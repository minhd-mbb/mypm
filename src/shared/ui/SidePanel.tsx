import { useContext, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { DockContext } from '../layout/dock';
import { useFullViewStore } from '../lib/fullView';
import { usedKeyboard } from '../lib/lastInput';
import { Drawer } from './Drawer';

export interface SidePanelProps {
  /** Bỏ trống là đang mở. */
  open?: boolean;
  onClose: () => void;
  /** Tên cho trình đọc màn hình; tiêu đề hiển thị do nội dung tự vẽ. */
  title: string;
  /** Phần cố định ở đáy, thường chứa nút. */
  footer?: ReactNode;
  /** Chỉ áp dụng khi là drawer. */
  frosted?: boolean | number;
  children: ReactNode;
}

/**
 * Khung chi tiết bên phải. Vùng module đủ rộng thì ghim cạnh nội dung: không che, không khóa phần còn lại. Không đủ chỗ
 * hoặc đang toàn màn hình thì là `Drawer`.
 */
export function SidePanel({ open = true, ...props }: SidePanelProps) {
  const slot = useContext(DockContext);
  const covered = useFullViewStore((s) => s.count > 0);
  if (!slot || covered) return <Drawer side="right" open={open} {...props} />;
  return open ? createPortal(<Docked {...props} />, slot) : null;
}

function Docked({ onClose, title, footer, children }: Omit<SidePanelProps, 'open' | 'frosted'>) {
  const panel = useRef<HTMLElement>(null);
  /** Nơi đang focus lúc mở (hoặc lúc đổi nội dung từ bên ngoài), để trả về khi đóng. */
  const opener = useRef<HTMLElement | null>(null);
  const hadFocus = useRef(false);

  useLayoutEffect(() => {
    const element = panel.current!;
    const active = document.activeElement;
    if (element.contains(active)) return;
    // Đổi nội dung làm mất phần tử đang focus trong khung: giữ focus ở lại khung.
    if (active === document.body && hadFocus.current) element.focus();
    else if (active instanceof HTMLElement) {
      opener.current = active;
      if (usedKeyboard()) element.focus();
    }
  }, [title]);

  // Dọn trước khi khung rời màn: focus còn trong khung thì trả về; đã sang chỗ khác thì để yên.
  useLayoutEffect(() => {
    const element = panel.current!;
    return () => {
      if (element.contains(document.activeElement) && opener.current?.isConnected) opener.current.focus();
    };
  }, []);

  return (
    <aside
      ref={panel}
      tabIndex={-1}
      aria-label={title}
      className="flex min-h-0 flex-1 flex-col text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:ring-inset"
      onFocus={() => (hadFocus.current = true)}
      onKeyDown={(event) => {
        // Popover, hộp thoại và ô nhập tự xử lý Esc thì đã đánh dấu sự kiện.
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        onClose();
      }}
    >
      {children}
      {footer && <div className="flex shrink-0 justify-end gap-2 border-t border-line p-3">{footer}</div>}
    </aside>
  );
}
