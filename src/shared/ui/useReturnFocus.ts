import { useRef } from 'react';

/**
 * Hộp thoại mở bằng trạng thái (không có nút Trigger của Radix) nên tự nhớ phần tử đang focus
 * và trả focus về đó khi đóng.
 */
export function useReturnFocus() {
  const previous = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: () => {
      previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      if (previous.current?.isConnected) previous.current.focus();
    },
  };
}
