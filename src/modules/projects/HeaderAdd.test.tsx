/** Nút "Thêm {cấp con}" ở đầu trang. */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSession } from '../../shared/auth/session';
import { resetStore } from '../../test/api';
import { NO_FILTER } from './domain/filter';
import ProjectsModule from './ProjectsModule';
import { useProjectsUi } from './store/ui';

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/${path}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
const header = () => within(screen.getByRole('banner'));
const add = () => header().queryByRole('button', { name: /^Thêm / });
const viewer = () => useSession.setState((s) => ({ user: s.user && { ...s.user, role: 'viewer' } }));

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, lock: null });
});

describe('nút Thêm ở đầu trang', () => {
  it.each([
    ['list', 'Thêm Space'],
    ['list?scope=s1', 'Thêm Project'],
    ['kanban?scope=s1-p1', 'Thêm Epic'],
    ['today?scope=s1-p1-e1', 'Thêm Task'],
    ['list?scope=s1-p1-e1-t1', 'Thêm Subtask'],
  ])('%s: "%s", là nút chính', (path, label) => {
    open(path);
    expect(add()).toHaveAccessibleName(label);
    expect(add()).toHaveClass('bg-primary');
  });

  it('bấm thì mở bảng thêm mới', async () => {
    open('list?scope=s1-p1');
    await userEvent.click(add()!);
    expect(await screen.findByRole('dialog', { name: /Thêm Epic/ })).toBeInTheDocument();
  });

  it('Subtask và view Lặp lại thì không có', () => {
    const { unmount } = open('list?scope=s1-p1-e1-t1-u1');
    expect(add()).not.toBeInTheDocument();
    unmount();
    open('recurring?scope=s1-p1');
    expect(header().queryByRole('button', { name: 'Thêm Epic' })).not.toBeInTheDocument();
  });

  it('người chỉ xem không thấy, kể cả ở gốc', () => {
    viewer();
    const { unmount } = open('list?scope=s1-p1');
    expect(add()).not.toBeInTheDocument();
    unmount();
    open('list');
    expect(add()).not.toBeInTheDocument();
  });
});
