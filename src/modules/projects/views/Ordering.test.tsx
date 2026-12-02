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
// Bốn Subtask của T1 bắt đầu 04/10, 03/10, 10/10, 03/10 theo thứ tự tạo.
const [U1, U2, U3, U4] = [1, 2, 3, 4].map((n) => `${T1}-u${n}`);
const BY_DATE = [U2, U4, U1, U3];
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
  useProjectsUi.setState({ expanded: {}, focus: {}, sidebarOpen: {}, order: {}, filter: NO_FILTER, lastScope: null });
});

describe('thứ tự dùng chung: Danh sách, thanh bên, Mục con', () => {
  it('mặc định theo ngày bắt đầu ở Danh sách', async () => {
    open(`/projects/list?scope=${T1}`);
    await screen.findByRole('button', { name: name(U1) });
    expect(byPosition(BY_DATE, title)).toEqual(BY_DATE);
    expect(byPosition([U1, U2, U3, U4], title)).toEqual(BY_DATE);
  });

  it('đã lưu thứ tự thì Danh sách theo thứ tự đó', async () => {
    useProjectsUi.setState({ order: { [T1]: [U3, U1] } });
    open(`/projects/list?scope=${T1}`);
    await screen.findByRole('button', { name: name(U1) });
    expect(byPosition([U1, U2, U3, U4], title)).toEqual([U3, U1, U2, U4]);
  });

  it('thanh bên theo ngày, rồi theo thứ tự đã lưu', async () => {
    useProjectsUi.setState({ sidebarOpen: { [PROJECT]: true } });
    const view = open(`/projects/list?scope=${PROJECT}`);
    const nav = () => within(screen.getByRole('navigation', { name: 'Phạm vi dự án' }));
    await nav().findByRole('button', { name: name(E1) });
    expect(byPosition([E1, E2, E3], (id) => nav().getByRole('button', { name: name(id) }))).toEqual([E3, E2, E1]);
    view.unmount();
    useProjectsUi.setState({ order: { [PROJECT]: [E1] } });
    open(`/projects/list?scope=${PROJECT}`);
    await nav().findByRole('button', { name: name(E1) });
    expect(byPosition([E1, E2, E3], (id) => nav().getByRole('button', { name: name(id) }))).toEqual([E1, E3, E2]);
  });

  it('"Mục con" trong bảng chi tiết theo cùng thứ tự', async () => {
    useProjectsUi.setState({ order: { [T1]: [U3] } });
    open(`/projects/list?scope=${EPIC}&item=${T1}`);
    const panel = await screen.findByRole('dialog');
    const items = within(panel).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual(
      [U3, U2, U4, U1].map((id) => expect.stringContaining(name(id))),
    );
  });
});

describe('thứ tự ở Gantt', () => {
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

  it('mặc định theo ngày, đã lưu thì theo thứ tự đã lưu', () => {
    const first = show();
    expect(bars(first.container)).toEqual([T1, ...BY_DATE]);
    first.unmount();
    useProjectsUi.setState({ order: { [T1]: [U3, U1] } });
    expect(bars(show().container)).toEqual([T1, U3, U1, U2, U4]);
  });

  it('đang kéo thanh qua ngày của mục khác thì dòng đứng yên, thả xong mới xếp lại', () => {
    const { container } = show();
    const handle = container.querySelector<HTMLElement>(`[data-bar="${U3}"]`)!;
    fireEvent.pointerDown(handle, { button: 0, clientX: 500, pointerType: 'mouse' });
    // 20 ngày về trước: ngày bắt đầu mới sớm hơn mọi mục khác.
    fireEvent.pointerMove(handle, { clientX: 500 - 20 * 14 });
    expect(bars(container)).toEqual([T1, ...BY_DATE]);
    fireEvent.pointerUp(handle, { clientX: 500 - 20 * 14 });
    expect(bars(container)).toEqual([T1, U3, U2, U4, U1]);
  });
});
