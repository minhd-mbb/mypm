import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { GanttView } from './GanttView';

const EPIC = 's1-p1-e1';
const T1 = `${EPIC}-t1`;
// Bốn Subtask của T1 bắt đầu 04/10, 03/10, 10/10, 03/10 theo thứ tự tạo (Rank mặc định).
const [U1, U2, U3, U4] = [1, 2, 3, 4].map((n) => `${T1}-u${n}`);
const CREATED = [U1, U2, U3, U4];
const PROJECT = 's1-p1';
// Ba Epic của dự án này bắt đầu 03/10, 30/09, 21/09 theo thứ tự tạo.
const [E1, E2, E3] = [1, 2, 3].map((n) => `${PROJECT}-e${n}`);

const name = (id: string) => useData.getState().items[id].name;
/** Các mã sắp theo vị trí trên màn hình của phần tử `find`. */
const byPosition = (ids: string[], find: (id: string) => Element) =>
  [...ids].sort((a, b) => (find(a).compareDocumentPosition(find(b)) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
const title = (id: string) => screen.getByRole('button', { name: name(id) });

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ expanded: {}, focus: {}, sidebarOpen: {}, filter: NO_FILTER, lastScope: null });
});

const rank = (ids: string[]) => useData.getState().reorder(ids);

describe('Rank dùng chung: Danh sách, thanh bên, Mục con', () => {
  it('mặc định theo thứ tự tạo, không theo ngày bắt đầu', async () => {
    open(`/projects/list?scope=${T1}`);
    await screen.findByRole('button', { name: name(U1) });
    expect(byPosition([U4, U3, U2, U1], title)).toEqual(CREATED);
  });

  it('đổi Rank thì Danh sách theo Rank mới', async () => {
    rank([U3, U1, U2, U4]);
    open(`/projects/list?scope=${T1}`);
    await screen.findByRole('button', { name: name(U1) });
    expect(byPosition(CREATED, title)).toEqual([U3, U1, U2, U4]);
  });

  it('thanh bên theo thứ tự tạo, rồi theo Rank mới', async () => {
    useProjectsUi.setState({ sidebarOpen: { [PROJECT]: true } });
    const view = open(`/projects/list?scope=${PROJECT}`);
    const nav = () => within(screen.getByRole('navigation', { name: 'Phạm vi dự án' }));
    const shown = () => byPosition([E3, E2, E1], (id) => nav().getByRole('button', { name: name(id) }));
    await nav().findByRole('button', { name: name(E1) });
    expect(shown()).toEqual([E1, E2, E3]);
    view.unmount();
    rank([E3, E1, E2]);
    open(`/projects/list?scope=${PROJECT}`);
    await nav().findByRole('button', { name: name(E1) });
    expect(shown()).toEqual([E3, E1, E2]);
  });

  it('"Mục con" trong bảng chi tiết theo cùng thứ tự', async () => {
    rank([U3, U1, U2, U4]);
    open(`/projects/list?scope=${EPIC}&item=${T1}`);
    const panel = await screen.findByRole('dialog');
    const items = within(panel).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual([U3, U1, U2, U4].map((id) => expect.stringContaining(name(id))));
  });
});

describe('Rank ở Gantt', () => {
  const show = () =>
    render(
      <MemoryRouter initialEntries={[`/projects/gantt?scope=${T1}`]}>
        <GanttView />
      </MemoryRouter>,
    );
  const bars = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('[data-bar]')].map((el) => el.dataset.bar);

  beforeEach(() => {
    HTMLElement.prototype.setPointerCapture = () => {};
  });

  it('kéo thanh qua ngày của mục khác không đổi thứ tự dòng', () => {
    const { container } = show();
    const handle = container.querySelector<HTMLElement>(`[data-bar="${U3}"]`)!;
    fireEvent.pointerDown(handle, { button: 0, clientX: 500, pointerType: 'mouse' });
    // 20 ngày về trước: ngày bắt đầu mới sớm hơn mọi mục khác.
    fireEvent.pointerMove(handle, { clientX: 500 - 20 * 14 });
    expect(bars(container)).toEqual([T1, ...CREATED]);
    fireEvent.pointerUp(handle, { clientX: 500 - 20 * 14 });
    expect(bars(container)).toEqual([T1, ...CREATED]);
  });
});
