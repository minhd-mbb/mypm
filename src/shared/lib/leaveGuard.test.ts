// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import type { MouseEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { guardLink, hold, leave, useLeaveGuard } from './leaveGuard';

/** Guard đang hỏi: giữ `next` lại tới khi test gọi `answer`. */
function asking() {
  let asked = true;
  let next: (() => void) | undefined;
  const view = renderHook(() =>
    useLeaveGuard((n) => {
      if (!asked) return false;
      next = n;
      return true;
    }),
  );
  return {
    answer: () => {
      asked = false;
      next?.();
    },
    unmount: view.unmount,
  };
}

const click = (patch: Partial<MouseEvent> = {}) =>
  ({ button: 0, preventDefault: vi.fn(), ...patch }) as unknown as MouseEvent;

describe('chặn rời đi', () => {
  it('không có gì chưa lưu thì đi ngay', () => {
    const go = vi.fn();
    leave(go);
    expect(go).toHaveBeenCalledOnce();
  });

  it('đang hỏi thì chưa đi; trả lời rồi mới đi', () => {
    const guard = asking();
    const go = vi.fn();
    leave(go);
    expect(go).not.toHaveBeenCalled();
    guard.answer();
    expect(go).toHaveBeenCalledOnce();
    guard.unmount();
  });

  it('hai chỗ chưa lưu thì hỏi lần lượt', () => {
    const first = asking();
    const second = asking();
    const go = vi.fn();
    leave(go);
    first.answer();
    expect(go).not.toHaveBeenCalled();
    second.answer();
    expect(go).toHaveBeenCalledOnce();
    first.unmount();
    second.unmount();
  });

  // Bản nháp giữ trong state thì chưa kịp sạch lúc gọi tiếp: đã trả lời rồi thì không hỏi lại.
  it('chỗ đã trả lời không bị hỏi lần nữa', () => {
    let times = 0;
    let next: (() => void) | undefined;
    const view = renderHook(() =>
      useLeaveGuard((n) => {
        times++;
        next = n;
        return true;
      }),
    );
    const go = vi.fn();
    leave(go);
    next?.();
    expect(go).toHaveBeenCalledOnce();
    expect(times).toBe(1);
    view.unmount();
  });

  it('gỡ khỏi màn thì thôi chặn', () => {
    asking().unmount();
    expect(hold(vi.fn())).toBe(false);
  });

  it('liên kết: chặn bấm thường, để yên Ctrl, Cmd, Shift và nút giữa (mở tab mới)', () => {
    const guard = asking();
    const plain = click();
    guardLink(plain, vi.fn());
    expect(plain.preventDefault).toHaveBeenCalled();
    for (const patch of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
      const other = click(patch);
      guardLink(other, vi.fn());
      expect(other.preventDefault).not.toHaveBeenCalled();
    }
    guard.unmount();
  });
});
