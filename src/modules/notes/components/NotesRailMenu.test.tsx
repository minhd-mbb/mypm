import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { ModuleSwitcher } from '../../../app/ModuleSwitcher';
import { MODULES } from '../../../app/modules';
import { resetStore } from '../../../test/api';

let url = '';
function Probe() {
  const location = useLocation();
  url = location.pathname + location.search;
  return null;
}
const show = (layout: 'rail' | 'list' = 'rail') =>
  render(
    <MemoryRouter initialEntries={['/projects/list']}>
      <ModuleSwitcher layout={layout} />
      <Probe />
    </MemoryRouter>,
  );
const item = (name: string) => screen.getByRole('menuitem', { name });
const open = () => userEvent.click(screen.getByRole('button', { name: 'Notes' }));

beforeEach(() => {
  const api = resetStore();
  api.noteFolders = [
    { id: 'a', parentId: null, name: 'Công việc' },
    { id: 'b', parentId: 'a', name: 'Năm' },
    { id: 'c', parentId: 'b', name: 'Họp' },
    { id: 'd', parentId: null, name: 'Cá nhân' },
  ];
});

describe('menu Notes trên cột trái', () => {
  it('Notes đứng ngay dưới Free mindmap', () => {
    expect(MODULES.map((m) => m.id)).toEqual(['projects', 'mindmaps', 'notes', 'reports', 'settings']);
    expect(MODULES[2].label).toBe('Notes');
  });

  it('mở menu thấy Mở Notes và các folder cấp 1', async () => {
    show();
    await open();
    await screen.findByRole('menuitem', { name: 'Công việc' });
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Mở Notes', 'Cá nhân', 'Công việc']);
    await userEvent.click(item('Mở Notes'));
    expect(url).toBe('/notes');
  });

  it('đi tới folder cấp 3 bằng bàn phím', async () => {
    show();
    screen.getByRole('button', { name: 'Notes' }).focus();
    await userEvent.keyboard('{Enter}');
    await screen.findByRole('menuitem', { name: 'Công việc' });
    item('Công việc').focus();
    await userEvent.keyboard('{ArrowRight}');
    // Mục đầu của submenu là chính folder đó.
    expect(screen.getAllByRole('menuitem', { name: 'Công việc' })).toHaveLength(2);
    item('Năm').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(item('Họp')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(url).toBe('/notes?folder=c');
  });

  it('menu trượt trên màn hẹp: liên kết thường tới /notes', async () => {
    show('list');
    await userEvent.click(screen.getByRole('link', { name: 'Notes' }));
    expect(url).toBe('/notes');
  });
});
