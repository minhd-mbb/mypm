import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetFolders } from '../store/folders';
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
const icon = () => screen.getByRole('link', { name: 'Notes' });
const panel = () => screen.queryByRole('dialog', { name: 'Folder của Notes' });
const hover = async () => {
  await userEvent.hover(icon());
  return screen.findByRole('dialog', { name: 'Folder của Notes' });
};
const names = () => within(panel()!).getAllByRole('link').map((link) => link.textContent);

let api: ReturnType<typeof resetStore>;
beforeEach(() => {
  api = resetStore();
  resetFolders();
  api.noteFolders = [
    { id: 'a', parentId: null, name: 'Công việc' },
    { id: 'b', parentId: 'a', name: 'Năm' },
    { id: 'd', parentId: null, name: 'Cá nhân' },
  ];
});

describe('menu Notes trên cột trái', () => {
  it('Notes đứng ngay dưới Free mindmap', () => {
    expect(MODULES.map((m) => m.id)).toEqual(['projects', 'mindmaps', 'notes', 'reports', 'settings']);
    expect(MODULES[2].label).toBe('Notes');
  });

  it('rê chuột tới icon thì tự hiện, chỉ có folder cấp 1', async () => {
    show();
    await hover();
    expect(names()).toEqual(['Cá nhân', 'Công việc']);
    expect(url).toBe('/projects/list');
  });

  it('bấm icon vào folder gốc của Notes', async () => {
    show();
    await userEvent.click(icon());
    expect(url).toBe('/notes');
    expect(icon()).toHaveAttribute('aria-current', 'page');
  });

  it('bấm một folder trong bảng thì tới folder đó và bảng đóng', async () => {
    show();
    await hover();
    await userEvent.click(within(panel()!).getByRole('link', { name: 'Công việc' }));
    expect(url).toBe('/notes?folder=a');
    expect(panel()).not.toBeInTheDocument();
  });

  it('chuột rời đi thì bảng đóng', async () => {
    show();
    await hover();
    await userEvent.unhover(icon());
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
  });

  it('rê chuột không lấy mất focus đang có', async () => {
    render(
      <MemoryRouter>
        <input aria-label="đang gõ" />
        <ModuleSwitcher layout="rail" />
      </MemoryRouter>,
    );
    screen.getByRole('textbox').focus();
    await hover();
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('bàn phím: mũi tên mở bảng và di chuyển, Esc đóng và về icon', async () => {
    show();
    icon().focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(screen.getByRole('link', { name: 'Cá nhân' })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('link', { name: 'Công việc' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(panel()).not.toBeInTheDocument();
    expect(icon()).toHaveFocus();
  });

  it('chưa có folder nào thì không hiện bảng, chỉ có nhãn tên', async () => {
    api.noteFolders = [];
    show();
    await userEvent.hover(icon());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Notes');
    expect(panel()).not.toBeInTheDocument();
  });

  it('menu trượt trên màn hẹp: liên kết thường tới /notes', async () => {
    show('list');
    await userEvent.click(screen.getByRole('link', { name: 'Notes' }));
    expect(url).toBe('/notes');
  });
});
