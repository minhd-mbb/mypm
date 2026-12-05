import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PasswordInput } from './PasswordInput';

const box = () => screen.getByLabelText('Mật khẩu');

describe('PasswordInput', () => {
  it('con mắt hiện, ẩn nội dung; không gửi form', async () => {
    const submitted = vi.fn((event: Event) => event.preventDefault());
    render(
      <form onSubmit={(e) => submitted(e.nativeEvent)}>
        <PasswordInput aria-label="Mật khẩu" autoComplete="current-password" />
      </form>,
    );
    expect(box()).toHaveAttribute('type', 'password');
    expect(box()).toHaveAttribute('autocomplete', 'current-password');
    await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
    expect(box()).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }));
    expect(box()).toHaveAttribute('type', 'password');
    expect(submitted).not.toHaveBeenCalled();
  });

  it('con mắt nằm trong khung của ô', () => {
    render(<PasswordInput aria-label="Mật khẩu" />);
    expect(box().parentElement).toContainElement(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
    expect(box().parentElement).toHaveClass('relative');
  });

  it.each([
    [undefined, 'h-10'],
    ['md' as const, 'h-10'],
    ['lg' as const, 'h-12'],
  ])('size %s', (size, height) => {
    render(<PasswordInput aria-label="Mật khẩu" size={size} />);
    expect(box()).toHaveClass(height);
  });

  it('khóa ô thì khóa cả con mắt', () => {
    render(<PasswordInput aria-label="Mật khẩu" disabled />);
    expect(screen.getByRole('button', { name: 'Hiện mật khẩu' })).toBeDisabled();
  });
});
