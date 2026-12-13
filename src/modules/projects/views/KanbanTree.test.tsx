import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const T1 = 's1-p1-e1-t1';
const open = async (view: string, scope: string) => {
  render(
    <MemoryRouter initialEntries={[`/projects/${view}?scope=${scope}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole('navigation', { name: 'Phạm vi dự án' });
};
const tree = () => screen.getByRole('navigation', { name: 'Phạm vi dự án' });
const name = (id: string) => useData.getState().items[id].name;
const inTree = (id: string) => within(tree()).queryByRole('button', { name: name(id) });

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {}, filter: NO_FILTER, lock: null, sidebarOpen: {} });
});

describe('cây thư mục ở Kanban', () => {
  it('mở Epic ra Task, chọn Task thì bảng hiện Subtask; Task không có nút lock', async () => {
    await open('kanban', 's1-p1-e1');
    expect(inTree(T1)).toBeNull();
    await userEvent.click(within(inTree('s1-p1-e1')!.closest('div')!).getByRole('button', { expanded: false }));
    await userEvent.click(inTree(T1)!);
    expect(document.querySelectorAll('[data-card]')).toHaveLength(4);
    expect(within(tree()).queryByRole('button', { name: `Lock tại node ${name(T1)}` })).toBeNull();
  });

  it('vào thẳng một Task thì cây đã mở tới đó', async () => {
    await open('kanban', T1);
    expect(inTree(T1)).not.toBeNull();
  });

  it('view khác vẫn chỉ tới Epic', async () => {
    await open('list', T1);
    expect(inTree(T1)).toBeNull();
  });
});
