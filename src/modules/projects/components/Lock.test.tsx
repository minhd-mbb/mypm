import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes as RouterRoutes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFloatMessages } from '../../../shared/lib/floatMessage';
import { VersionFooter } from '../../../shared/ui/VersionFooter';
import { resetStore, type FakeApi } from '../../../test/api';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { LockBadge } from './LockBadge';

let api: FakeApi;
let search = '';
const name = (id: string) => api.items[id].name;

function Probe() {
  search = useLocation().search;
  return null;
}
const show = (url = '/projects/list') =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Probe />
      <Routes />
    </MemoryRouter>,
  );
function Routes() {
  const path = useLocation().pathname;
  return (
    <>
      {path.startsWith('/projects') && <Module />}
      <VersionFooter badge={<LockBadge />} />
    </>
  );
}
// `ProjectsModule` khai báo route tương đối nên đặt dưới `projects/*` như ở ứng dụng.
function Module() {
  return (
    <RouterRoutes>
      <Route path="projects/*" element={<ProjectsModule />} />
    </RouterRoutes>
  );
}

const tree = () => within(screen.getByRole('navigation', { name: 'Phạm vi dự án' }));
const main = () => within(screen.getByRole('main'));
const crumbs = () => screen.getByRole('navigation', { name: 'Phạm vi' });
const lock = (id: string) => userEvent.click(tree().getByRole('button', { name: `Lock tại node ${name(id)}` }));
const badge = () => screen.queryByRole('status', { name: 'Đang lock phạm vi' });

beforeEach(() => {
  api = resetStore();
  useProjectsUi.setState({ lock: null, sidebarOpen: {}, expanded: {}, focus: {}, lastScope: null, lastView: 'list' });
  useFloatMessages.setState({ items: [] });
  // jsdom chưa có hai API này, React Flow (Mindmap) cần để dựng nút.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    'DOMMatrixReadOnly',
    class {
      m22 = 1;
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

describe('khóa phạm vi', () => {
  it('lock một Project: chọn node, báo float message 5 giây, cây chỉ còn nhánh đó, có badge', async () => {
    show();
    await lock('s1-p1');
    expect(search).toBe('?scope=s1-p1');
    expect(useFloatMessages.getState().items).toMatchObject([{ content: `Đã lock tại node ${name('s1-p1')}`, timeout: 5 }]);
    expect(tree().queryByRole('button', { name: 'MyPM' })).toBeNull();
    expect(tree().queryByRole('button', { name: 'Thêm Space' })).toBeNull();
    for (const id of ['s1', 's2', 's1-p2']) expect(tree().queryByRole('button', { name: name(id) })).toBeNull();
    // Node lock mở sẵn để thấy Epic.
    expect(tree().getByRole('button', { name: name('s1-p1-e1') })).toBeInTheDocument();
    expect(badge()).toHaveTextContent(`Đang lock tại node ${name('s1-p1')}.`);
    expect(crumbs()).not.toHaveTextContent(name('s1'));
  });

  it('lock node con thì khóa chuyển xuống; mở lock hiện lại cây, giữ node đang chọn', async () => {
    show();
    await lock('s1-p1');
    await lock('s1-p1-e1');
    expect(useProjectsUi.getState().lock).toBe('s1-p1-e1');
    expect(tree().queryByRole('button', { name: name('s1-p1') })).toBeNull();
    await userEvent.click(tree().getByRole('button', { name: `Mở lock tại node ${name('s1-p1-e1')}` }));
    expect(useProjectsUi.getState().lock).toBeNull();
    expect(tree().getByRole('button', { name: 'MyPM' })).toBeInTheDocument();
    expect(search).toBe('?scope=s1-p1-e1');
    expect(badge()).toBeNull();
  });

  it('Thoát trên badge mở lock', async () => {
    show();
    await lock('s2');
    await userEvent.click(within(badge()!).getByRole('button', { name: 'Thoát' }));
    expect(badge()).toBeNull();
    expect(tree().getByRole('button', { name: name('s1') })).toBeInTheDocument();
  });

  it('phạm vi, mục mở trên URL nằm ngoài vùng khóa thì về node lock', async () => {
    useProjectsUi.setState({ lock: 's1-p1' });
    show('/projects/list?scope=s2&item=s2-p1');
    await waitFor(() => expect(search).toBe('?scope=s1-p1'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each(['list', 'gantt', 'mindmap'])('%s chỉ hiện từ node lock trở xuống', async (view) => {
    useProjectsUi.setState({ lock: 's1-p1' });
    show(`/projects/${view}`);
    expect((await main().findAllByText(name('s1-p1'))).length).toBeGreaterThan(0);
    expect(search).toBe('?scope=s1-p1');
    // Tên Space s1 trùng tiêu đề cột (cũng là nút sort) nên chỉ xét nút ngoài hàng tiêu đề.
    const named = main().queryAllByRole('button', { name: name('s1'), hidden: true });
    expect(named.filter((el) => !el.closest('th'))).toEqual([]);
    for (const id of ['s1-p2', 's2']) expect(main().queryByText(name(id))).toBeNull();
  });

  it('đường dẫn trong bảng chi tiết bắt đầu từ node lock', async () => {
    useProjectsUi.setState({ lock: 's1-p1' });
    show('/projects/list?scope=s1-p1&item=s1-p1-e1-t1');
    const panel = within(await screen.findByRole('dialog'));
    expect(panel.queryByRole('button', { name: name('s1') })).toBeNull();
    expect(panel.getByRole('button', { name: name('s1-p1') })).toBeInTheDocument();
  });

  it('Lịch giữ cây đầy đủ và không ép phạm vi', async () => {
    useProjectsUi.setState({ lock: 's1-p1' });
    show('/projects/recurring?scope=s2');
    expect(await screen.findByRole('navigation', { name: 'Phạm vi dự án' })).toBeInTheDocument();
    expect(tree().getByRole('button', { name: 'MyPM' })).toBeInTheDocument();
    expect(tree().getByRole('button', { name: name('s2') })).toBeInTheDocument();
    expect(search).toBe('?scope=s2');
    expect(badge()).toBeInTheDocument();
  });

  it('xóa node đang lock thì tự mở lock', async () => {
    useProjectsUi.setState({ lock: 's1-p1' });
    show();
    const rest = Object.fromEntries(Object.entries(useData.getState().items).filter(([id]) => !id.startsWith('s1-p1')));
    act(() => useData.setState({ items: rest }));
    await waitFor(() => expect(useProjectsUi.getState().lock).toBeNull());
    expect(badge()).toBeNull();
  });

  it('dữ liệu chưa tải xong thì giữ nguyên lock', () => {
    useProjectsUi.setState({ lock: 's1-p1' });
    useData.setState({ items: {}, loadState: 'error' });
    show('/khac');
    expect(useProjectsUi.getState().lock).toBe('s1-p1');
  });

  it.each(['<script>', 7, { a: 1 }])('giá trị lock lạ trong bộ nhớ trình duyệt bị bỏ: %j', async (value) => {
    localStorage.setItem('mypm-projects-ui', JSON.stringify({ state: { lock: value }, version: 0 }));
    await useProjectsUi.persist.rehydrate();
    expect(useProjectsUi.getState().lock).toBeNull();
  });
});
