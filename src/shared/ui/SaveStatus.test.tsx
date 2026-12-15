import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SaveState } from '../lib/autosave';
import { SaveStatus } from './SaveStatus';

let current: { state: SaveState; dueAt: number | null } = { state: 'saved', dueAt: null };
const listeners = new Set<() => void>();
const read = () => current;
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const set = (state: SaveState, dueAt: number | null = null) =>
  act(() => {
    current = { state, dueAt };
    listeners.forEach((listener) => listener());
  });
const show = () => render(<SaveStatus read={read} subscribe={subscribe} />);

afterEach(() => {
  current = { state: 'saved', dueAt: null };
  vi.useRealTimers();
});

describe('SaveStatus', () => {
  it('đã lưu, đang lưu', () => {
    show();
    expect(screen.getByText('Saved')).toBeInTheDocument();
    set('saving');
    expect(screen.getByText('Đang lưu…')).toBeInTheDocument();
  });

  it('đang chờ: đếm ngược theo giây', async () => {
    vi.useFakeTimers();
    show();
    set('pending', Date.now() + 5000);
    expect(screen.getByText('Thay đổi chờ lưu (còn 5 giây)')).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(screen.getByText('Thay đổi chờ lưu (còn 3 giây)')).toBeInTheDocument();
  });

  it.each(['error', 'conflict'] as const)('%s: báo cho trình đọc màn hình', (state) => {
    show();
    set(state);
    expect(screen.getByRole('alert')).toHaveTextContent('Chưa lưu được');
  });

  it('gỡ ra thì bỏ đăng ký', () => {
    show().unmount();
    expect(listeners.size).toBe(0);
  });
});
