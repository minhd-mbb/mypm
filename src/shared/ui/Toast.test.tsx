import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toast } from './Toast';

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it('hiện thông báo, nút hành động và nút đóng', () => {
    const onClose = vi.fn();
    const onClick = vi.fn();
    render(<Toast open message="Đã chuyển 3 mục." action={{ label: 'Hoàn tác', onClick }} onClose={onClose} />);
    expect(screen.getAllByText('Đã chuyển 3 mục.').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Hoàn tác' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalled();
  });

  it('bấm nút đóng thì gọi onClose', () => {
    const onClose = vi.fn();
    render(<Toast open message="Xong" onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('tự đóng sau đúng 10 giây', () => {
    const onClose = vi.fn();
    render(<Toast open message="Xong" onClose={onClose} />);
    wait(9999);
    expect(onClose).not.toHaveBeenCalled();
    wait(1);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('dừng đếm khi đang trỏ vào, rời đi thì đếm tiếp', () => {
    const onClose = vi.fn();
    render(<Toast open message="Xong" onClose={onClose} />);
    const viewport = screen.getByRole('list');
    wait(5000);
    fireEvent.pointerMove(viewport);
    wait(20000);
    expect(onClose).not.toHaveBeenCalled();
    // Radix nghe pointerleave ở khung bao ngoài danh sách.
    fireEvent.pointerLeave(viewport.parentElement!);
    wait(5000);
    expect(onClose).toHaveBeenCalledOnce();
  });
});
