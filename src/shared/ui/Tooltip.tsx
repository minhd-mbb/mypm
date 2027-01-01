import * as RadixTooltip from '@radix-ui/react-tooltip';
import type { ReactElement } from 'react';

export interface TooltipProps {
  content: string;
  /** Một phần tử nhận được focus (nút, liên kết). */
  children: ReactElement;
  side?: 'top' | 'bottom' | 'left' | 'right';
  /** Tạm không hiện nhãn (ví dụ đang có bảng khác ở cạnh nút); nút không bị dựng lại. */
  disabled?: boolean;
}

/** Nhãn nổi hiện ngay khi trỏ hoặc focus; tự lật khi sát mép và không bị khung cuộn cắt. */
export function Tooltip({ content, children, side = 'top', disabled }: TooltipProps) {
  return (
    <RadixTooltip.Provider delayDuration={0} disableHoverableContent>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        {!disabled && (
          <RadixTooltip.Portal>
            <RadixTooltip.Content
              side={side}
              sideOffset={4}
              collisionPadding={8}
              className="z-[70] max-w-80 rounded-md bg-ink px-2 py-1 text-xs font-medium whitespace-pre-line text-surface"
            >
              {content}
            </RadixTooltip.Content>
          </RadixTooltip.Portal>
        )}
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
