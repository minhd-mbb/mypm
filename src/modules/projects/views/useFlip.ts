import { useLayoutEffect, useRef, type RefObject } from 'react';

const DURATION = 300;

/**
 * Card đổi chỗ thì trượt từ chỗ cũ sang chỗ mới. So theo `data-card` nên card sang cột khác (phần tử mới) vẫn trượt.
 * `skip`: card đang được kéo, đã đi theo con trỏ.
 */
export function useFlip(board: RefObject<HTMLElement | null>, skip: string | null) {
  const last = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    const root = board.current;
    if (!root) return;
    const origin = root.getBoundingClientRect();
    const next = new Map<string, { x: number; y: number }>();
    for (const el of root.querySelectorAll<HTMLElement>('[data-card]')) {
      const id = el.dataset.card!;
      const rect = el.getBoundingClientRect();
      // Tính theo bảng để cuộn không bị coi là dời chỗ.
      const at = { x: rect.left - origin.left, y: rect.top - origin.top };
      next.set(id, at);
      const from = last.current.get(id);
      if (!from || id === skip || (from.x === at.x && from.y === at.y)) continue;
      el.animate?.(
        [{ transform: `translate(${from.x - at.x}px, ${from.y - at.y}px)` }, { transform: 'none' }],
        { duration: DURATION, easing: 'ease-out' },
      );
    }
    last.current = next;
  });
}
