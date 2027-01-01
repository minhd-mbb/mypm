import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('nút bo 8px, chữ thường; nút thường có viền', () => {
    render(<Button size="sm">Lưu</Button>);
    const button = screen.getByRole('button', { name: 'Lưu' });
    expect(button).toHaveClass('rounded-lg', 'border', 'border-line-strong', 'bg-surface', 'font-semibold');
    expect(button).toHaveClass('min-h-8', 'pointer-coarse:min-h-11');
    expect(button.className).not.toMatch(/rounded-full|uppercase|tracking-wide/);
  });

  it('nút đang bật có viền primary, không chỉ đổi nền', () => {
    render(<Button aria-pressed>Gấp</Button>);
    expect(screen.getByRole('button')).toHaveClass('aria-pressed:border-primary', 'aria-pressed:bg-selected');
  });

  it('nút chính và nút chỉ có icon cũng bo 8px', () => {
    render(
      <>
        <Button variant="primary">Thêm</Button>
        <Button variant="icon" aria-label="Đóng" />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Thêm' })).toHaveClass('bg-primary', 'rounded-lg');
    expect(screen.getByRole('button', { name: 'Đóng' })).toHaveClass('size-10', 'rounded-lg');
  });
});
