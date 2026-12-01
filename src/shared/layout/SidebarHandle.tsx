import { useRef, type KeyboardEvent } from 'react';
import { SIDEBAR_MAX, SIDEBAR_MIN, SIDEBAR_STEP, useSidebarWidth } from './sidebarWidth';

/** Mép phải của thanh bên: kéo chuột hoặc dùng phím để đổi độ rộng, bấm đúp để rộng nhất. */
export function SidebarHandle() {
  const width = useSidebarWidth((s) => s.width);
  const setWidth = useSidebarWidth((s) => s.setWidth);
  /** Điểm bắt đầu kéo; `null` khi không kéo. */
  const drag = useRef<{ x: number; width: number } | null>(null);
  const stop = () => {
    drag.current = null;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const next = {
      ArrowLeft: width - SIDEBAR_STEP,
      ArrowRight: width + SIDEBAR_STEP,
      Home: SIDEBAR_MIN,
      End: SIDEBAR_MAX,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setWidth(next);
  };

  return (
    <div
      role="separator"
      aria-label="Độ rộng thanh bên"
      aria-orientation="vertical"
      aria-valuenow={width}
      aria-valuemin={SIDEBAR_MIN}
      aria-valuemax={SIDEBAR_MAX}
      tabIndex={0}
      className="absolute inset-y-0 -right-1 z-40 w-2 cursor-col-resize touch-none select-none hover:bg-primary/40 focus-visible:bg-primary/60 focus-visible:outline-none active:bg-primary/60"
      onKeyDown={onKeyDown}
      onDoubleClick={() => setWidth(SIDEBAR_MAX)}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        // Giữ sự kiện chuột khi con trỏ rời khỏi mép.
        e.currentTarget.setPointerCapture?.(e.pointerId);
        drag.current = { x: e.clientX, width };
      }}
      onPointerMove={(e) => {
        if (drag.current) setWidth(drag.current.width + e.clientX - drag.current.x);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
    />
  );
}
