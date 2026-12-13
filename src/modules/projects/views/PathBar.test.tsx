import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useSheetDraft } from '../store/sheetDraft';
import { useProjectsUi } from '../store/ui';

function Url() {
  const { pathname, search } = useLocation();
  return <p data-testid="url">{pathname + search}</p>;
}
const open = async (view: string, scope?: string) => {
  render(
    <MemoryRouter initialEntries={[`/projects/${view}${scope ? `?scope=${scope}` : ''}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
      <Url />
    </MemoryRouter>,
  );
  await screen.findByRole('navigation', { name: 'Đường dẫn' });
};
const bar = () => screen.getByRole('navigation', { name: 'Đường dẫn' });
const names = (...ids: string[]) => ids.map((id) => useData.getState().items[id].name);
const parts = () => within(bar()).queryAllByRole('button').map((b) => b.textContent);
const press = (id: string) => userEvent.click(within(bar()).getByRole('button', { name: names(id)[0] }));
const url = () => screen.getByTestId('url').textContent;

beforeEach(() => {
  resetStore();
  useSheetDraft.getState().clear();
  useProjectsUi.setState({ expanded: {}, focus: {}, filter: NO_FILTER, lock: null });
});

describe.each(['kanban', 'excel'])('đường dẫn ở %s', (view) => {
  it('đủ từ Space tới node đang chọn; bấm một phần thì chuyển tới đó', async () => {
    await open(view, 's1-p1-e1');
    expect(parts()).toEqual(names('s1', 's1-p1', 's1-p1-e1'));
    await press('s1-p1');
    expect(url()).toBe(`/projects/${view}?scope=s1-p1`);
    expect(parts()).toEqual(names('s1', 's1-p1'));
    expect(useProjectsUi.getState().lock).toBeNull();
  });

  it('đang lock: vẫn hiện đủ; bấm ngoài vùng lock thì lock chuyển sang node vừa bấm', async () => {
    useProjectsUi.setState({ lock: 's1-p1-e1' });
    await open(view, 's1-p1-e1-t1');
    expect(parts()).toEqual(names('s1', 's1-p1', 's1-p1-e1', 's1-p1-e1-t1'));
    // Trong vùng lock: chỉ đổi phạm vi.
    await press('s1-p1-e1');
    expect(useProjectsUi.getState().lock).toBe('s1-p1-e1');
    await press('s1-p1');
    expect(useProjectsUi.getState().lock).toBe('s1-p1');
    expect(url()).toBe(`/projects/${view}?scope=s1-p1`);
    expect(useFloatMessages.getState().items.at(-1)).toMatchObject({
      content: `Đã lock tại node ${names('s1-p1')[0]}`,
      timeout: 5,
    });
  });
});

it('chưa chọn node nào thì chỉ ghi MyPM', async () => {
  await open('kanban');
  expect(bar()).toHaveTextContent('MyPM');
  expect(parts()).toEqual([]);
});
