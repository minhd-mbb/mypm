import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';

describe('Dialog', () => {
  it('hiện đủ ba nút theo tham số actions', () => {
    render(
      <Dialog open onClose={vi.fn()} title="Lưu thay đổi?" actions={[{ label: 'Hủy' }, { label: 'Bỏ' }, { label: 'Lưu' }]} />,
    );
    expect(screen.getByRole('dialog', { name: 'Lưu thay đổi?' })).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Hủy', 'Bỏ', 'Lưu']);
  });

  it('bấm nút thì chạy hành động rồi đóng', async () => {
    const onClose = vi.fn();
    const onDelete = vi.fn();
    render(<Dialog open onClose={onClose} title="Xóa?" actions={[{ label: 'Xóa', onClick: onDelete }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    expect(onDelete).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closeOnClick=false giữ hộp thoại mở', async () => {
    const onClose = vi.fn();
    render(<Dialog open onClose={onClose} title="Kiểm tra" actions={[{ label: 'Thử', closeOnClick: false }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Thử' }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Esc đóng hộp thoại', async () => {
    const onClose = vi.fn();
    render(<Dialog open onClose={onClose} title="Thông báo" actions={[{ label: 'OK' }]} />);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('dismissible=false thì Esc không đóng', async () => {
    const onClose = vi.fn();
    render(<Dialog open dismissible={false} onClose={onClose} title="Bắt buộc" actions={[{ label: 'OK' }]} />);
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
  });
});
