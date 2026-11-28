import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Button } from '../../../shared/ui/Button';
import { useData, type StatusUndo } from '../store/data';
import { UNDO_DURATION, undoMessage } from './undo';

/**
 * Dải hoàn tác nằm trong bảng chi tiết. Bảng giữ focus bên trong nó nên Toast bên ngoài không
 * dùng được bằng bàn phím; ở đây Tab tới được và Esc vẫn đóng bảng.
 */
export function UndoBar({ undo }: { undo: StatusUndo }) {
  const undoStatus = useData((s) => s.undoStatus);
  const dismiss = useData((s) => s.dismissUndo);
  const undoButton = useRef<HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const remaining = useRef(UNDO_DURATION);

  // Dừng thì giữ lại phần thời gian còn lại, chạy tiếp từ đó.
  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const timer = window.setTimeout(dismiss, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - startedAt;
    };
  }, [paused, dismiss]);

  // F8 đưa focus tới thông báo, giống Toast khi không mở bảng.
  const onKey = useCallback((event: KeyboardEvent) => {
    if (event.key !== 'F8') return;
    event.preventDefault();
    undoButton.current?.focus();
  }, []);
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onKey]);

  /** Dải sắp biến mất: đưa focus về bảng trước để người dùng bàn phím không bị lạc. */
  const leave = (action: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus();
    action();
  };

  return (
    <div
      role="status"
      className="flex shrink-0 items-center gap-2 border-t border-line bg-surface py-2 pr-2 pl-4 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      <span className="min-w-0 flex-1 text-sm">{undoMessage(undo)}</span>
      <Button ref={undoButton} size="sm" aria-keyshortcuts="F8" onClick={leave(undoStatus)}>
        Hoàn tác
      </Button>
      <Button variant="icon" size="sm" aria-label="Đóng thông báo" onClick={leave(dismiss)}>
        <X className="size-4" />
      </Button>
    </div>
  );
}
