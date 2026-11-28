import * as RadixToast from '@radix-ui/react-toast';
import { X } from 'lucide-react';
import { Button } from './Button';

export interface ToastProps {
  open: boolean;
  message: string;
  action?: { label: string; onClick: () => void };
  /** Mili giây trước khi tự đóng; dừng đếm khi đang trỏ hoặc focus vào. */
  duration?: number;
  onClose: () => void;
}

/**
 * Một thông báo ngắn ở góc dưới. Bấm vào nó không đóng hộp thoại hoặc bảng trượt đang mở;
 * phím F8 đưa focus tới vùng thông báo.
 */
export function Toast({ open, message, action, duration = 10000, onClose }: ToastProps) {
  return (
    <RadixToast.Provider label="Thông báo" duration={duration} swipeDirection="right">
      <RadixToast.Root
        open={open}
        onOpenChange={(next) => !next && onClose()}
        className="pointer-events-auto flex items-center gap-2 rounded-xl border border-line-strong bg-surface py-2 pr-2 pl-4 text-ink shadow-2xl"
      >
        <RadixToast.Description className="min-w-0 flex-1 text-sm">{message}</RadixToast.Description>
        {action && (
          <RadixToast.Action asChild altText={action.label}>
            <Button size="sm" onClick={action.onClick}>
              {action.label}
            </Button>
          </RadixToast.Action>
        )}
        <RadixToast.Close asChild>
          <Button variant="icon" size="sm" aria-label="Đóng thông báo">
            <X className="size-4" />
          </Button>
        </RadixToast.Close>
      </RadixToast.Root>
      {/* Điện thoại: nằm trên thanh điều hướng dưới và chừa vùng an toàn. */}
      <RadixToast.Viewport className="pointer-events-auto fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[60] w-[calc(100%-2rem)] max-w-sm outline-none empty:pointer-events-none sm:bottom-10" />
    </RadixToast.Provider>
  );
}
