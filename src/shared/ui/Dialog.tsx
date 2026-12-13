import * as RadixDialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';
import { frostProps } from '../lib/frosted';
import { Button, type ButtonVariant } from './Button';
import { useReturnFocus } from './useReturnFocus';

export interface DialogAction {
  label: string;
  onClick?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  autoFocus?: boolean;
  /** Mặc định đóng hộp thoại sau khi bấm. */
  closeOnClick?: boolean;
}

/** Một đến ba nút, xếp từ phụ (trái) đến chính (phải). */
export type DialogActions = [DialogAction] | [DialogAction, DialogAction] | [DialogAction, DialogAction, DialogAction];

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  actions: DialogActions;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** false: không đóng bằng Esc hoặc bấm ra ngoài. */
  dismissible?: boolean;
  /** Nền mờ kiểu kính: `true` đục 30%, hoặc 0–100. Mặc định tắt. */
  frosted?: boolean | number;
  children?: ReactNode;
}

const SIZE = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' } as const;

export function Dialog({
  open,
  onClose,
  title,
  description,
  actions,
  size = 'sm',
  dismissible = true,
  frosted,
  children,
}: DialogProps) {
  const focus = useReturnFocus();
  const frost = frostProps(frosted);
  const guard = (event: Event) => {
    if (!dismissible) event.preventDefault();
  };
  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <RadixDialog.Content
          {...focus}
          {...(description ? {} : { 'aria-describedby': undefined })}
          onEscapeKeyDown={guard}
          onInteractOutside={guard}
          style={frost.style}
          className={`${frost.className} fixed top-1/2 left-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-xl border border-line bg-surface p-5 text-ink shadow-2xl focus:outline-none ${SIZE[size]}`}
        >
          <RadixDialog.Title className="text-base font-semibold">{title}</RadixDialog.Title>
          {description && <RadixDialog.Description className="text-sm text-secondary">{description}</RadixDialog.Description>}
          {children && <div className="min-h-0 overflow-y-auto">{children}</div>}
          <div className="flex flex-wrap justify-end gap-2">
            {actions.map(({ label, onClick, closeOnClick = true, ...action }) => (
              <Button
                key={label}
                {...action}
                onClick={() => {
                  onClick?.();
                  if (closeOnClick) onClose();
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
