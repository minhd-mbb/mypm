/** Số việc đang mở cạnh mỗi node của cây. */
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import { openLeaves } from '../domain/dueRules';
import { buildTree } from '../domain/tree';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const tree = () => within(screen.getAllByRole('navigation', { name: 'Phạm vi dự án' })[0]);
const open = () =>
  render(
    <MemoryRouter initialEntries={['/projects/list']}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, lock: null, sidebarOpen: {} });
});

describe('số việc đang mở trên cây', () => {
  it('mỗi node ghi số việc cuối nhánh chưa Done, Cancelled; gốc MyPM ghi tổng', () => {
    open();
    const full = buildTree(useData.getState().items);
    const space = full.byId.s1;
    const count = openLeaves(full, 's1').length;
    expect(count).toBeGreaterThan(0);
    const button = tree().getByRole('button', { name: space.name });
    expect(button).toHaveAccessibleDescription(`${count} việc đang mở`);
    expect(button).toHaveTextContent(String(count));
    expect(tree().getByRole('button', { name: 'MyPM' })).toHaveAccessibleDescription(
      `${openLeaves(full, null).length} việc đang mở`,
    );
  });
});
