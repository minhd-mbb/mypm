/** Mỗi trang có một tiêu đề `h1`, và bàn phím bỏ qua được thanh điều hướng. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../test/api';
import App from './App';

beforeEach(() => {
  resetStore();
});
const open = (path: string) => {
  window.history.pushState({}, '', path);
  render(<App />);
};

describe('tiêu đề trang', () => {
  it.each([
    ['/projects/list', 'Dự án: Danh sách'],
    ['/notes', 'Notes'],
    ['/mindmaps', 'Free mindmap'],
    ['/reports/due', 'Hạn công việc'],
    ['/settings/appearance', 'Giao diện'],
    ['/khong-co', 'Không tìm thấy'],
  ])('%s có đúng một h1', async (path, name) => {
    open(path);
    expect(await screen.findByRole('heading', { level: 1, name })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});

describe('bỏ qua tới nội dung', () => {
  it('là điểm Tab đầu tiên và đưa focus vào nội dung, không đổi địa chỉ', async () => {
    open('/settings/appearance');
    await screen.findByRole('heading', { level: 1 });
    await userEvent.tab();
    const skip = screen.getByRole('link', { name: 'Bỏ qua tới nội dung' });
    expect(skip).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
    expect(window.location.hash).toBe('');
  });
});
