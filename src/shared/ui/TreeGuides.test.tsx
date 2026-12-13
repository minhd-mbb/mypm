import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TreeGuides } from './TreeGuides';

const lines = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('[data-line]')].map((l) => l.dataset.line);

describe('TreeGuides', () => {
  it('gốc không mở được thì không có đường, không có nút', () => {
    const { container } = render(<TreeGuides depth={0} rails={[]} last />);
    expect(lines(container)).toEqual([]);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('dòng cuối nhánh kết thúc ở góc; cấp cha còn anh em thì kẻ tiếp', () => {
    const { container } = render(<TreeGuides depth={2} rails={[true]} last />);
    expect(lines(container)).toEqual(['rail', 'up', 'across', 'leaf']);
  });

  it('dòng chưa cuối kẻ tiếp xuống dưới', () => {
    const { container } = render(<TreeGuides depth={1} rails={[]} last={false} />);
    expect(lines(container)).toEqual(['up', 'down', 'across', 'leaf']);
  });

  it('nút + mở nhánh, − đóng nhánh; bấm không lan ra ngoài', () => {
    const onToggle = vi.fn();
    const outside = vi.fn();
    const { container, rerender } = render(
      <div onClick={outside}>
        <TreeGuides depth={0} rails={[]} last open={false} onToggle={onToggle} label="Dự án A" />
      </div>,
    );
    const button = screen.getByRole('button', { name: 'Mở nhánh Dự án A' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(outside).not.toHaveBeenCalled();

    rerender(<TreeGuides depth={0} rails={[]} last open onToggle={onToggle} />);
    expect(screen.getByRole('button', { name: 'Đóng nhánh' })).toHaveAttribute('aria-expanded', 'true');
    // Đang mở: có đoạn nối xuống cấp dưới.
    expect(lines(container)).toEqual(['stem']);
  });
});
