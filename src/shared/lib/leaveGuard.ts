/**
 * Một chỗ duy nhất để hỏi về chữ chưa lưu trước khi rời đi. Nơi có chữ chưa lưu đăng ký bằng `useLeaveGuard`; mọi
 * thao tác điều hướng trong ứng dụng đi qua `leave` hoặc `guardLink`. Nút Back của trình duyệt không đi qua đây.
 */
import { useEffect, useRef, type MouseEvent } from 'react';

/** Trả `true` nếu giữ lại để hỏi; hỏi xong thì gọi `next`. */
type Guard = (next: () => void) => boolean;

const guards = new Set<Guard>();

/** Hỏi lần lượt; nơi đã trả lời thì thôi, chỉ hỏi tiếp những nơi sau nó. */
function ask(rest: Guard[], next: () => void): boolean {
  return rest.some((guard, index) =>
    guard(() => {
      if (!ask(rest.slice(index + 1), next)) next();
    }),
  );
}

/** Có nơi nào giữ lại không. Giữ thì sau khi trả lời, `next` được chạy. */
export function hold(next: () => void): boolean {
  return ask([...guards], next);
}

export function leave(proceed: () => void): void {
  if (!hold(proceed)) proceed();
}

/** Cho `onClick` của liên kết. Bấm kèm phím hoặc nút giữa là mở tab mới, màn hiện tại không mất gì. */
export function guardLink(event: MouseEvent, proceed: () => void): void {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (hold(proceed)) event.preventDefault();
}

export function useLeaveGuard(guard: Guard): void {
  const latest = useRef(guard);
  latest.current = guard;
  useEffect(() => {
    const entry: Guard = (next) => latest.current(next);
    guards.add(entry);
    return () => {
      guards.delete(entry);
    };
  }, []);
}
