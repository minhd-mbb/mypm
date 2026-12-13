import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
  it('thanh trên chỉ có icon, trỏ vào thì hiện ngay tên view; thanh dưới giữ chữ', async () => {
    show();
    const [header, bottom] = await screen.findAllByRole('navigation', { name: 'Kiểu xem' });
    const gantt = within(header).getByRole('link', { name: 'Gantt' });
    expect(gantt).toHaveTextContent('');
    expect(gantt).not.toHaveAttribute('title');
    // Tooltip bọc liên kết không được làm mất lớp kiểu của nó.
    expect(gantt.className).not.toContain('=>');
    expect(within(bottom).getByRole('link', { name: 'Gantt' })).toHaveTextContent('Gantt');
    await userEvent.hover(gantt);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Gantt');
  });
});
