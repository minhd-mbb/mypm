import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Menu, type MenuItem } from './Menu';

const select = vi.fn();
const items: MenuItem[] = [
  { id: 'mot', label: 'Một', onSelect: () => select('mot') },
  { id: 'hai', label: 'Hai', onSelect: () => select('hai') },
  { id: 'xoa', label: 'Xóa', tone: 'danger', onSelect: () => select('xoa') },
  { id: 'khoa', label: 'Bị khóa', disabled: true, onSelect: () => select('khoa') },
];
const show = () => render(<Menu label="Thao tác" trigger={<button type="button">Mở</button>} items={items} />);
const item = (name: string) => screen.getByRole('menuitem', { name });

describe('Menu', () => {
  it('mở bằng bàn phím, di chuyển bằng mũi tên, chọn được, trả focus', async () => {
    select.mockClear();
    show();
    screen.getByRole('button', { name: 'Mở' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('menu', { name: 'Thao tác' })).toBeInTheDocument();
    await userEvent.keyboard('{ArrowDown}');
    expect(item('Hai')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(select).toHaveBeenCalledWith('hai');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mở' })).toHaveFocus();
  });

  it('Esc đóng, không chọn gì', async () => {
    select.mockClear();
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Mở' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(select).not.toHaveBeenCalled();
  });

  it('mục bị khóa được đánh dấu cho trình đọc màn hình', async () => {
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Mở' }));
    expect(item('Bị khóa')).toHaveAttribute('aria-disabled', 'true');
  });
});
