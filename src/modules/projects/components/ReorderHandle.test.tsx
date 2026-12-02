import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReorderHandle } from './ReorderHandle';

const handle = () => screen.getByRole('button', { name: 'Đổi thứ tự Việc A' });

describe('ReorderHandle', () => {
  it('là nút có tên đọc được', () => {
    render(<ReorderHandle label="Đổi thứ tự Việc A" onMove={() => {}} />);
    expect(handle()).toHaveAttribute('type', 'button');
  });

  it('mũi tên lên, xuống gọi onMove; phím khác bỏ qua', async () => {
    const onMove = vi.fn();
    render(<ReorderHandle label="Đổi thứ tự Việc A" onMove={onMove} />);
    handle().focus();
    await userEvent.keyboard('{ArrowUp}{ArrowDown}{ArrowLeft}a{Enter}');
    expect(onMove.mock.calls).toEqual([[-1], [1]]);
  });

  it('chặn cuộn trang khi dùng mũi tên', () => {
    render(<ReorderHandle label="Đổi thứ tự Việc A" onMove={() => {}} />);
    expect(fireEvent.keyDown(handle(), { key: 'ArrowDown' })).toBe(false);
    expect(fireEvent.keyDown(handle(), { key: 'Tab' })).toBe(true);
  });

  it('nhận các sự kiện kéo từ bên ngoài', () => {
    const onPointerDown = vi.fn();
    render(<ReorderHandle label="Đổi thứ tự Việc A" onMove={() => {}} dragProps={{ onPointerDown }} />);
    fireEvent.pointerDown(handle());
    expect(onPointerDown).toHaveBeenCalledOnce();
  });
});
