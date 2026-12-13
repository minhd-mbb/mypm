import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { useData } from '../store/data';
import { buildTree } from '../domain/tree';
import { Sidebar } from './Sidebar';

beforeEach(() => {
  resetStore();
});

describe('Cây thư mục bên trái: đường kẻ', () => {
  it('cấp dưới có đường nối; dấu +/− mở đóng nhánh', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/projects/list']}>
        <Sidebar tree={buildTree(useData.getState().items)} onNavigate={() => {}} />
      </MemoryRouter>,
    );
    expect(container.querySelector('[data-line="up"]')).not.toBeNull();
    const space = useData.getState().items.s1.name;
    const before = screen.getAllByRole('listitem').length;
    await userEvent.click(screen.getByRole('button', { name: `Đóng nhánh ${space}` }));
    expect(screen.getAllByRole('listitem').length).toBeLessThan(before);
  });
});
