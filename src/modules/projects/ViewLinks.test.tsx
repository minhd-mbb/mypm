import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../test/api';
import ProjectsModule from './ProjectsModule';

beforeEach(() => {
  resetStore();
});

const show = () =>
  render(
    <MemoryRouter initialEntries={['/projects/list']}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );

describe('Nút chọn view', () => {
  it('thanh trên là tab chữ đúng thứ tự, view đang mở được đánh dấu; địa chỉ giữ nguyên', async () => {
    show();
    const [header, bottom] = await screen.findAllByRole('navigation', { name: 'Kiểu xem' });
    const links = within(header).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual([
      'Hôm nay',
      'Danh sách',
      'Lịch',
      'Lặp lại',
      'Gantt',
      'Kanban',
      'Excel',
      'Mindmap',
    ]);
    expect(within(header).getByRole('link', { name: 'Danh sách' })).toHaveAttribute('aria-current', 'page');
    // Đổi nhãn không được đổi địa chỉ: liên kết đã lưu vẫn mở đúng.
    expect(links[0].getAttribute('href')).toMatch(/^\/projects\/today/);
    expect(within(bottom).getByRole('link', { name: 'Gantt' })).toHaveTextContent('Gantt');
  });
});
