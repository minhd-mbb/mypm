/** Kéo một điểm (điểm đổi cỡ của hình, đầu của đường rời): xem trước khi kéo, ghi một lần khi thả. */
import { useReactFlow } from '@xyflow/react';
import { useRef, type PointerEvent } from 'react';
import type { Diagram, XY } from '../../domain/diagram';
import { useDiagram } from './context';

/** `change` tính bản mới từ bản lúc bắt đầu kéo và vị trí con trỏ (đã bám lưới), nên mọi bước không cộng dồn. */
export function useDragPoint() {
  const { data, commit, preview } = useDiagram();
  const flow = useReactFlow();
  const from = useRef<Diagram | null>(null);

  return (change: (base: Diagram, to: XY) => Diagram) => {
    const next = (event: PointerEvent) =>
      change(from.current!, flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }, { snapToGrid: true }));
    return {
      onClick: (event: React.MouseEvent) => event.stopPropagation(),
      onPointerDown: (event: PointerEvent) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
        from.current = data;
      },
      onPointerMove: (event: PointerEvent) => {
        if (from.current) preview(next(event));
      },
      onPointerUp: (event: PointerEvent) => {
        if (!from.current) return;
        const result = next(event);
        const before = from.current;
        from.current = null;
        preview(null);
        if (JSON.stringify(result) !== JSON.stringify(before)) commit(result);
      },
      onPointerCancel: () => {
        from.current = null;
        preview(null);
      },
    };
  };
}
