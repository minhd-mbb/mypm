import * as RadixDialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';
import { frostProps } from '../lib/frosted';
import { useReturnFocus } from './useReturnFocus';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  side: 'left' | 'right';
  /** Tên cho trình đọc màn hình; tiêu đề hiển thị do nội dung tự vẽ. */
  title: string;
  /** Phần cố định ở đáy, thường chứa nút. */
  footer?: ReactNode;
  /** Nền mờ kiểu kính: `true` đục 30%, hoặc 0–100. Mặc định tắt. */
  frosted?: boolean | number;
  children: ReactNode;
}

const SIDE = {
  left: 'left-0 w-72 max-w-[85%] border-r',
  right: 'right-0 w-full max-w-md border-l',
} as const;

/** Bảng trượt từ cạnh màn hình: giữ focus, đóng bằng Esc hoặc bấm nền mờ. */
export function Drawer({ open, onClose, side, title, footer, frosted, children }: DrawerProps) {
  const focus = useReturnFocus();
  const frost = frostProps(frosted);
  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <RadixDialog.Content
          {...focus}
          aria-describedby={undefined}
          style={frost.style}
          className={`${frost.className} fixed inset-y-0 z-50 flex flex-col border-line bg-surface text-ink shadow-2xl focus:outline-none ${SIDE[side]}`}
        >
          <RadixDialog.Title className="sr-only">{title}</RadixDialog.Title>
          {children}
          {footer && <div className="flex shrink-0 justify-end gap-2 border-t border-line p-3">{footer}</div>}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
